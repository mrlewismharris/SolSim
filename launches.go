package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
	"net/url"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"sync"
	"time"
)

// One shared Launch Library 2 request covers both sides of liftoff. Stay
// below the unauthenticated limit of 15 requests/hour even after a failure.
const (
	launchURL      = "https://ll.thespacedevs.com/2.3.0/launches/"
	launchInterval = 5 * time.Minute
)

type launchEvent struct {
	ID            string   `json:"id"`
	Title         string   `json:"title"`
	Time          int64    `json:"time"` // All times are Unix milliseconds.
	PreviousTime  int64    `json:"previousTime,omitempty"`
	WindowEnd     int64    `json:"windowEnd,omitempty"`
	Precision     string   `json:"precision"`
	Status        string   `json:"status"`
	Description   string   `json:"description"`
	Update        string   `json:"update,omitempty"`
	Location      string   `json:"location"`
	Lat           *float64 `json:"lat,omitempty"`
	Lon           *float64 `json:"lon,omitempty"`
	SourceURL     string   `json:"sourceUrl,omitempty"`
	VideoURL      string   `json:"videoUrl,omitempty"`
	TrajectoryURL string   `json:"trajectoryUrl,omitempty"`
	WebcastLive   bool     `json:"webcastLive"`
}

type launchSchedule struct {
	Launches []launchEvent `json:"launches"`
	Updated  int64         `json:"updated"`
	Next     int64         `json:"next"`
	Stale    bool          `json:"stale"`
}

type launchCache struct {
	mu       sync.Mutex
	dir      string
	endpoint string
	client   http.Client
	schedule launchSchedule
}

func newLaunchCache(dir string) *launchCache {
	c := &launchCache{dir: dir, endpoint: launchURL, client: http.Client{Timeout: 8 * time.Second}}
	c.schedule = launchSchedule{Launches: []launchEvent{}, Stale: true}
	if dir != "" {
		b, err := os.ReadFile(filepath.Join(dir, "launches.json"))
		var saved launchSchedule
		if err == nil && json.Unmarshal(b, &saved) == nil && saved.Launches != nil {
			c.schedule = saved
		}
	}
	return c
}

func (c *launchCache) serve(w http.ResponseWriter, r *http.Request) {
	schedule := c.read()
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	json.NewEncoder(w).Encode(schedule)
}

// Refresh only when the calendar is in use. Concurrent viewers wait for
// the same bounded request. A failed refresh never replaces the last result.
func (c *launchCache) read() launchSchedule {
	c.mu.Lock()
	defer c.mu.Unlock()
	now := time.Now().UTC()
	if c.schedule.Next > now.UnixMilli() {
		return c.schedule
	}
	c.schedule.Next = now.Add(launchInterval).UnixMilli()
	launches, err := c.fetch(now)
	if err != nil {
		log.Println("Launch Library 2:", err)
		c.schedule.Stale = true
	} else {
		c.schedule.Launches = launches
		c.schedule.Updated = time.Now().UnixMilli()
		c.schedule.Stale = false
	}
	if c.dir != "" {
		b, err := json.Marshal(c.schedule)
		if err == nil {
			err = writeCache(c.dir, "launches.json", string(b))
		}
		if err != nil {
			log.Println("Cannot save launch schedule:", err)
		}
	}
	return c.schedule
}

func (c *launchCache) fetch(now time.Time) ([]launchEvent, error) {
	start := now.AddDate(0, 0, -14).Format("2006-01-02")
	res, err := c.client.Get(c.endpoint + "?limit=50&mode=detailed&net__gte=" + start + "T00:00:00Z&ordering=net")
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		if seconds, err := strconv.Atoi(res.Header.Get("Retry-After")); err == nil && seconds > 0 && seconds <= 86400 {
			c.schedule.Next = max(c.schedule.Next, now.Add(time.Duration(seconds)*time.Second).UnixMilli())
		}
		return nil, fmt.Errorf("HTTP %s", res.Status)
	}
	const maxSize = 8 << 20
	data, err := io.ReadAll(io.LimitReader(res.Body, maxSize+1))
	if err != nil {
		return nil, err
	}
	if len(data) > maxSize {
		return nil, fmt.Errorf("launch schedule exceeds size limit")
	}
	return parseLaunches(data, c.schedule.Launches)
}

type launchLink struct {
	URL  string
	Type struct{ Name string }
	Live bool
}

func launchLinkURL(raw string) string {
	u, err := url.Parse(raw)
	if err != nil || u.Scheme != "https" || u.Hostname() == "" || u.User != nil {
		return ""
	}
	return raw
}

// LL2's detailed mode includes webcast, status update and pad metadata.
// Keep broadcast activity independent of flight status and simulated paths.
func parseLaunches(data []byte, previous []launchEvent) ([]launchEvent, error) {
	var feed struct {
		Results []struct {
			ID, Slug, Name string
			Net            time.Time
			Precision      struct{ Name string } `json:"net_precision"`
			WindowEnd      time.Time             `json:"window_end"`
			Status         struct{ Abbrev, Name string }
			Mission        struct{ Description string }
			Pad            struct {
				Name                string
				Latitude, Longitude *float64
				Location            struct{ Name string }
			}
			Updates     []struct{ Comment string }
			Info        []launchLink `json:"info_urls"`
			Videos      []launchLink `json:"vid_urls"`
			WebcastLive bool         `json:"webcast_live"`
			FlightClub  string       `json:"flightclub_url"`
		}
	}
	if err := json.Unmarshal(data, &feed); err != nil {
		return nil, err
	}
	old := make(map[string]launchEvent, len(previous))
	for _, event := range previous {
		old[event.ID] = event
	}
	var events []launchEvent
	for _, row := range feed.Results {
		if row.ID == "" || row.Net.IsZero() || row.Name == "" {
			continue
		}
		switch row.Precision.Name {
		case "Second", "Minute", "Hour", "Morning", "Afternoon", "Day":
		default:
			// Month, quarter and year estimates carry placeholder dates.
			continue
		}
		e := launchEvent{
			ID: row.ID, Title: row.Name, Time: row.Net.UnixMilli(), Precision: row.Precision.Name,
			Status: row.Status.Abbrev, Description: strings.TrimSpace(row.Mission.Description),
			Location: row.Pad.Location.Name, WebcastLive: row.WebcastLive,
			TrajectoryURL: launchLinkURL(row.FlightClub),
		}
		if e.Status == "" {
			e.Status = row.Status.Name
		}
		if row.WindowEnd.After(row.Net) {
			e.WindowEnd = row.WindowEnd.UnixMilli()
		}
		if len(row.Updates) > 0 {
			e.Update = strings.TrimSpace(row.Updates[0].Comment)
		}
		if p, ok := old[e.ID]; ok {
			e.PreviousTime = p.PreviousTime
			if p.Time != e.Time {
				e.PreviousTime = p.Time
			}
		}
		if e.Location == "" {
			e.Location = row.Pad.Name
		}
		if lat, lon := row.Pad.Latitude, row.Pad.Longitude; lat != nil && lon != nil &&
			*lat >= -90 && *lat <= 90 && *lon >= -180 && *lon <= 180 {
			e.Lat, e.Lon = lat, lon
		}
		for _, link := range row.Info {
			if link.Type.Name == "Official Page" {
				if e.SourceURL = launchLinkURL(link.URL); e.SourceURL != "" {
					break
				}
			}
		}
		if e.SourceURL == "" && row.Slug != "" {
			e.SourceURL = "https://spacelaunchnow.app/launch/" + url.PathEscape(row.Slug) + "/"
		}
		for _, link := range row.Videos {
			if u := launchLinkURL(link.URL); u != "" {
				if e.WebcastLive && link.Live || link.Type.Name == "Official Webcast" && !e.WebcastLive {
					e.VideoURL = u
					break
				}
				if e.VideoURL == "" {
					e.VideoURL = u
				}
			}
		}
		events = append(events, e)
	}
	if len(events) == 0 {
		return nil, fmt.Errorf("no dated launches in response")
	}
	return events, nil
}
