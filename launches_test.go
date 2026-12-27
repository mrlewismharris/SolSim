package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

const launchFixture = `{"results":[
	{"id":"test","slug":"example","name":"Vehicle | Payload","net":"2026-12-27T01:02:03Z",
	 "window_end":"2026-12-27T01:40:00Z","net_precision":{"name":"Second"},
	 "status":{"name":"Go for Launch","abbrev":"Go"},"mission":{"description":"Test flight."},
	 "pad":{"location":{"name":"Test site"},"latitude":0,"longitude":-61.5},
	 "flightclub_url":"https://flightclub.io/result?llId=test",
	 "updates":[{"comment":"New launch window."},{"comment":"Older update."}],
	 "info_urls":[{"url":"https://example.org/flight","type":{"name":"Official Page"}}],
	 "vid_urls":[{"url":"https://example.org/mirror"},
	             {"url":"https://example.org/webcast","type":{"name":"Official Webcast"}}]},
	{"id":"live","slug":"launch-2","name":"In progress","net":"2026-12-27T02:00:00Z",
	 "net_precision":{"name":"Minute"},"status":{"abbrev":"In Flight"},"webcast_live":true,
	 "pad":{"latitude":100,"longitude":0},
	 "info_urls":[{"url":"javascript:alert(0)","type":{"name":"Official Page"}}],
	 "vid_urls":[{"url":"https://example.org/stream","type":{"name":"Official Webcast"}},
	             {"url":"https://example.org/now","live":true}]},
	{"id":"cancelled","name":"Cancelled","net":"2026-12-27T02:00:00Z","status":{"name":"Cancelled"},
	 "net_precision":{"name":"Day"},"vid_urls":[{"url":"data:text/html,hello"},{"url":"https://a@b.test/"}]},
	{"id":"uncertain","name":"Quarter estimate","net":"2026-12-31T00:00:00Z","net_precision":{"name":"Quarter 4"}},
	{"id":"incomplete","net_precision":{"name":"Day"}}
]}`

func TestLaunchFields(t *testing.T) {
	events, err := parseLaunches([]byte(launchFixture), nil)
	if err != nil || len(events) != 3 {
		t.Fatal(events, err)
	}
	first, second, third := events[0], events[1], events[2]
	if first.Status != "Go" || first.Title != "Vehicle | Payload" || first.Update != "New launch window." ||
		first.SourceURL != "https://example.org/flight" || first.VideoURL != "https://example.org/webcast" ||
		first.Description != "Test flight." || first.TrajectoryURL != "https://flightclub.io/result?llId=test" ||
		first.Location != "Test site" || first.Lat == nil || *first.Lat != 0 ||
		first.Lon == nil || *first.Lon != -61.5 || first.WindowEnd <= first.Time || first.PreviousTime != 0 {
		t.Fatal(first)
	}
	if !second.WebcastLive || second.Status != "In Flight" || second.VideoURL != "https://example.org/now" ||
		second.SourceURL != "https://spacelaunchnow.app/launch/launch-2/" || second.Lat != nil || second.Lon != nil {
		t.Fatal(second)
	}
	if third.Status != "Cancelled" || third.VideoURL != "" || third.Lat != nil || third.Lon != nil {
		t.Fatal(third)
	}
	for _, bad := range []string{`{}`, `{"results":[]}`, `{"results":[{}]}`, "<html>"} {
		if _, err := parseLaunches([]byte(bad), events); err == nil {
			t.Errorf("accepted malformed response %s", bad)
		}
	}
}

func TestLaunchCache(t *testing.T) {
	var calls atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query()
		if q.Get("net__gte") == "" || q.Get("ordering") != "net" || q.Get("mode") != "detailed" {
			t.Error(r.URL)
		}
		switch calls.Add(1) {
		case 1:
			fmt.Fprint(w, launchFixture)
		case 2, 3:
			fmt.Fprint(w, strings.Replace(launchFixture, "01:02:03", "01:20:00", 1))
		case 4:
			fmt.Fprint(w, `{"results":[]}`)
		default:
			w.Header().Set("Retry-After", "900")
			http.Error(w, "throttled", http.StatusTooManyRequests)
		}
	}))
	defer server.Close()
	dir := t.TempDir()
	open := func(dir string) *launchCache {
		c := newLaunchCache(dir)
		c.endpoint = server.URL
		return c
	}
	c := open(dir)
	// Simultaneous calendar views on the first read share a single fetch.
	var group sync.WaitGroup
	for i := 0; i < 8; i++ {
		group.Add(1)
		go func() {
			defer group.Done()
			w := httptest.NewRecorder()
			c.serve(w, httptest.NewRequest("GET", "/api/launches", nil))
			var s launchSchedule
			if err := json.Unmarshal(w.Body.Bytes(), &s); err != nil || s.Stale ||
				len(s.Launches) != 3 || s.Updated == 0 || s.Next <= s.Updated {
				t.Error(w.Body.String(), err)
			}
		}()
	}
	group.Wait()
	initial := c.read().Launches[0]
	c = open(dir)
	if c.read().Stale || calls.Load() != 1 {
		t.Fatal("restart ignored valid cache")
	}
	for i := 0; i < 2; i++ {
		c.schedule.Next = 0
		e := c.read().Launches[0]
		if e.PreviousTime != initial.Time || e.Time != time.Date(2026, 12, 27, 1, 20, 0, 0, time.UTC).UnixMilli() {
			t.Fatal("schedule change missing", e)
		}
	}
	success := c.read()
	c.schedule.Next = 0
	c.read()
	stale := open(dir).read()
	if !stale.Stale || stale.Updated != success.Updated || len(stale.Launches) != 3 ||
		stale.Launches[0].Time != success.Launches[0].Time || calls.Load() != 4 {
		t.Fatal("lost cache or failure cooldown", stale)
	}
	offline := open("").read()
	if !offline.Stale || offline.Launches == nil || len(offline.Launches) != 0 ||
		offline.Updated != 0 || offline.Next <= time.Now().Add(14*time.Minute).UnixMilli() {
		t.Fatal("invalid empty result or ignored retry delay", offline)
	}
}
