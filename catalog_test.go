package main

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestCatalog(t *testing.T) {
	c := newCache("")
	for _, path := range []string{"/api/satellites", "/api/tle"} {
		w := httptest.NewRecorder()
		c.serve(w, httptest.NewRequest("GET", path, nil))
		data := w.Body.String()
		rows := parse(data)
		if rows[iss].name == "" || (path == "/api/satellites" && rows["20580"].name == "") || (path == "/api/tle" && len(rows) != 1) {
			t.Fatal("invalid data", path)
		}
	}
	lines := strings.Split(c.data, "\n")
	for _, bad := range []string{"", "Forbidden", strings.Join(lines[:2], "\n"), strings.Join([]string{lines[0], lines[1], lines[5]}, "\n"), strings.Replace(c.station, "25544", "25545", 2)} {
		if parse(bad) != nil {
			t.Error("accepted incomplete, corrupted or mismatched elements")
		}
	}
}

func TestFallback(t *testing.T) {
	dir := t.TempDir()
	c := newCache(dir)
	newer := c.rows[iss]
	old, err := os.ReadFile("data/fallback.txt")
	if err != nil {
		t.Fatal(err)
	}
	for _, provider := range []string{mirror, satnogs} {
		c.rows[iss] = parse(string(old))[iss]
		c.update(func(url string) ([]byte, error) {
			if url == primary {
				return nil, errors.New("HTTP 403 Forbidden")
			}
			if url != provider {
				return []byte("invalid"), nil
			}
			if url == satnogs {
				return []byte(`[{"tle1":"` + newer.a + `","tle2":"` + newer.b + `"}]`), nil
			}
			return []byte(c.data), nil
		})
		expected := map[string]string{mirror: "Caelo Works mirror", satnogs: "SatNOGS"}[provider]
		o := c.published[iss]
		if o.Provider != expected || o.Updated == nil || c.published["20580"].Provider != "CelesTrak (bundled)" {
			t.Fatal("incorrect provider", o)
		}
		if c.rows[iss].epoch() != newer.epoch() || c.rows["20580"].name == "" {
			t.Fatal("fallback failed", provider)
		}
	}
	c.update(func(string) ([]byte, error) { return nil, errors.New("unavailable") })
	restored := newCache(dir)
	restored.next = time.Now().UTC().Add(interval)
	w := httptest.NewRecorder()
	restored.info(w, httptest.NewRequest("GET", "/api/orbit-info?id=25544", nil))
	var info struct {
		Provider      string
		Updated, Next time.Time
	}
	if err := json.Unmarshal(w.Body.Bytes(), &info); err != nil || info.Provider != "SatNOGS" || !info.Updated.Equal(*c.published[iss].Updated) || !info.Next.Equal(restored.next) {
		t.Fatal("metadata not preserved", w.Body.String())
	}
	if restored.data != c.data {
		t.Fatal("lost data on restart")
	}
	if _, err := os.Stat(filepath.Join(dir, "active.tle")); err != nil {
		t.Fatal(err)
	}
}

func TestPrimaryAndStaleMirror(t *testing.T) {
	c := newCache("")
	calls := 0
	c.update(func(string) ([]byte, error) { calls++; return []byte(c.data), nil })
	if calls != 1 {
		t.Fatal("unexpected fallback")
	}
	old, _ := os.ReadFile("data/fallback.txt")
	c.rows.merge(parse(string(old)), false)
	if c.rows[iss].text() != c.station {
		t.Fatal("downgraded ISS epoch")
	}
	if interval < 2*time.Hour {
		t.Fatal("refresh too frequent")
	}
}

func TestRestartCooldown(t *testing.T) {
	dir := t.TempDir()
	first := newCache(dir)
	if first.nextAttempt() != 0 {
		t.Fatal("first update delayed")
	}
	restarted := newCache(dir)
	if restarted.nextAttempt() < 2*time.Hour {
		t.Fatal("restart lost refresh cooldown")
	}
	old := time.Now().Add(-interval - time.Minute)
	if err := os.Chtimes(filepath.Join(dir, "last-attempt"), old, old); err != nil {
		t.Fatal(err)
	}
	if restarted.nextAttempt() != 0 {
		t.Fatal("expired cooldown suppressed refresh")
	}
}

func TestRefreshReport(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, "Already downloaded", http.StatusForbidden)
	}))
	defer server.Close()
	dir := t.TempDir()
	c := newCache(dir)
	c.update(func(url string) ([]byte, error) {
		if url == primary {
			return download(server.URL)
		}
		return nil, errors.New("timeout")
	})
	restored := newCache(dir)
	w := httptest.NewRecorder()
	restored.info(w, httptest.NewRequest("GET", "/api/orbit-info?id=20580", nil))
	var info struct{ Report refreshReport }
	if err := json.Unmarshal(w.Body.Bytes(), &info); err != nil {
		t.Fatal(err)
	}
	report := info.Report
	if report.Started.IsZero() || report.Status != "Failed" || len(report.Errors) != 3 || !strings.Contains(report.Errors[0], "HTTP 403 Forbidden · Already downloaded") {
		t.Fatal(report)
	}
	c.update(func(url string) ([]byte, error) {
		if url == primary {
			return nil, errors.New("HTTP 403 Forbidden")
		}
		if url == mirror {
			return []byte(c.data), nil
		}
		return nil, errors.New("timeout")
	})
	if c.report.Status != "Successful via mirror" || len(c.report.Errors) != 2 {
		t.Fatal(c.report)
	}
	c.update(func(string) ([]byte, error) { return []byte(c.data), nil })
	if c.report.Status != "Successful" || len(c.report.Errors) != 0 {
		t.Fatal(c.report)
	}
}

func TestV3Supplement(t *testing.T) {
	dir := t.TempDir()
	c := newCache(dir)
	data, err := os.ReadFile("data/starlink-v3.json")
	if err != nil {
		t.Fatal(err)
	}
	feed := append([]byte(`[{"OBJECT_NAME":"STARLINK-30107","OBJECT_ID":"2023-056A"},`), data[1:]...)
	if err := c.refreshV3(func(string) ([]byte, error) { return feed, nil }); err != nil {
		t.Fatal(err)
	}
	if c.refreshV3(func(string) ([]byte, error) { return []byte("[]"), nil }) == nil {
		t.Fatal("accepted empty supplement")
	}
	for _, current := range []*cache{c, newCache(dir)} {
		w := httptest.NewRecorder()
		current.serveV3(w, httptest.NewRequest("GET", "/api/starlink-v3", nil))
		var rows []json.RawMessage
		if err := json.Unmarshal(w.Body.Bytes(), &rows); err != nil || len(rows) != 76 {
			t.Fatalf("bad supplement: %d rows, %v", len(rows), err)
		}
	}
}
