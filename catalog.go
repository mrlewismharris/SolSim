package main

import (
	"bytes"
	"compress/gzip"
	_ "embed"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"maps"
	"net/http"
	"os"
	"path/filepath"
	"slices"
	"strconv"
	"strings"
	"sync"
	"time"
)

const (
	primary  = "https://celestrak.org/NORAD/elements/gp.php?GROUP=active&FORMAT=tle"
	mirror   = "https://raw.githubusercontent.com/caelo-works/tle-mirror/main/tle/active.tle"
	satnogs  = "https://db.satnogs.org/api/tle/"
	interval = 2*time.Hour + 5*time.Minute
	iss      = "25544"
)

//go:embed data/satellites.tle.gz
var snapshot []byte

type record struct{ name, a, b string }

func (r record) text() string { return r.name + "\n" + r.a + "\n" + r.b + "\n" }
func (r record) id() string   { return r.a[2:7] }

// Fixed-width YYDDD.dddddddd epochs sort chronologically for contemporary feeds.
func (r record) epoch() string { return r.a[18:32] }
func validLine(line string) bool {
	if len(line) != 69 {
		return false
	}
	sum := 0
	for _, c := range line[:68] {
		switch {
		case c == '-':
			sum++
		case c >= '0' && c <= '9':
			sum += int(c - '0')
		}
	}
	return line[68] == byte('0'+sum%10)
}
func (r record) valid() bool {
	if r.name == "" || !validLine(r.a) || !validLine(r.b) || !strings.HasPrefix(r.a, "1 ") || !strings.HasPrefix(r.b, "2 ") || r.id() != r.b[2:7] {
		return false
	}
	_, err := strconv.Atoi(r.epoch()[:2])
	day, e := strconv.ParseFloat(r.epoch()[2:], 64)
	return err == nil && e == nil && day >= 1 && day < 367
}

type records map[string]record

func parse(data string) records {
	lines := strings.Split(strings.TrimSpace(data), "\n")
	if len(lines)%3 != 0 {
		return nil
	}
	out := make(records, len(lines)/3)
	for i := 0; i < len(lines); i += 3 {
		r := record{strings.TrimSpace(lines[i]), strings.TrimSuffix(lines[i+1], "\r"), strings.TrimSuffix(lines[i+2], "\r")}
		if !r.valid() {
			return nil
		}
		out[r.id()] = r
	}
	return out
}

func (rows records) serialize() string {
	ids := make([]string, 0, len(rows))
	for id := range rows {
		ids = append(ids, id)
	}
	slices.Sort(ids)
	var buf strings.Builder
	buf.Grow(len(ids) * 165)
	for _, id := range ids {
		buf.WriteString(rows[id].text())
	}
	return buf.String()
}

// Only a complete primary catalogue can retire objects. A mirror may be older
// than the last successful refresh, and SatNOGS covers only part of the fleet.
func (rows records) merge(incoming records, authoritative bool) {
	for id, r := range incoming {
		if old, ok := rows[id]; !ok || r.epoch() > old.epoch() {
			rows[id] = r
		}
	}
	if authoritative {
		for id := range rows {
			if _, ok := incoming[id]; !ok {
				delete(rows, id)
			}
		}
	}
}

type origin struct {
	Provider string     `json:"provider"`
	Updated  *time.Time `json:"updated"`
	Epoch    string     `json:"epoch"`
}

type refreshReport struct {
	Started time.Time `json:"started"`
	Status  string    `json:"status"`
	Errors  []string  `json:"errors,omitempty"`
}

type cache struct {
	report            refreshReport
	origins           map[string]origin
	published         map[string]origin
	next              time.Time
	dir               string
	rows              records // only the refresh goroutine mutates these
	mu                sync.RWMutex
	data, station, v3 string
}

func (c *cache) publish() {
	data := c.rows.serialize()
	c.mu.Lock()
	c.published = maps.Clone(c.origins)
	c.data, c.station = data, c.rows[iss].text()
	c.mu.Unlock()
}
func newCache(dir string) *cache {
	reader, err := gzip.NewReader(bytes.NewReader(snapshot))
	if err != nil {
		panic(err)
	}
	defer reader.Close()
	data, err := io.ReadAll(reader)
	rows := parse(string(data))
	if err != nil || rows[iss].name == "" {
		panic("invalid bundled satellite data")
	}
	c := &cache{dir: dir, rows: rows, origins: make(map[string]origin)}
	bundledAt := reader.ModTime.UTC()
	for id, r := range rows {
		c.origins[id] = origin{"CelesTrak (bundled)", &bundledAt, r.epoch()}
	}
	if dir != "" {
		if data, err := os.ReadFile(filepath.Join(dir, "starlink-v3.json")); err == nil && json.Valid(data) {
			c.v3 = string(data)
		}
		if stamp, err := os.Stat(filepath.Join(dir, "last-attempt")); err == nil {
			c.report = refreshReport{Started: stamp.ModTime().UTC(), Status: "Unknown"}
		}
		if b, err := os.ReadFile(filepath.Join(dir, "refresh.json")); err == nil {
			var saved refreshReport
			if json.Unmarshal(b, &saved) == nil && !saved.Started.Before(c.report.Started) {
				if saved.Status == "In progress" {
					saved.Status = "Interrupted"
				}
				c.report = saved
			}
		}
		if b, e := os.ReadFile(filepath.Join(dir, "active.tle")); e == nil {
			if saved := parse(string(b)); saved[iss].name != "" && len(saved) >= len(rows)*9/10 {
				rows.merge(saved, saved[iss].epoch() >= rows[iss].epoch())
				var history map[string]origin
				if b, err := os.ReadFile(filepath.Join(dir, "origins.json")); err == nil {
					if json.Unmarshal(b, &history) != nil {
						history = nil
					}
				}
				for id, r := range rows {
					if o := history[id]; o.Epoch == r.epoch() {
						c.origins[id] = o
					} else if c.origins[id].Epoch != r.epoch() {
						c.origins[id] = origin{"Cached (unknown source)", nil, r.epoch()}
					}
				}
			}
		}
	}
	c.publish()
	return c
}
func (c *cache) info(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Query().Get("id")
	c.mu.RLock()
	o, ok := c.published[id]
	next, report := c.next, c.report
	c.mu.RUnlock()
	w.Header().Set("Cache-Control", "no-store")
	if !ok {
		http.NotFound(w, r)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(struct {
		origin
		Next   time.Time     `json:"next"`
		Report refreshReport `json:"report"`
	}{o, next, report})
}

func (c *cache) serve(w http.ResponseWriter, r *http.Request) {
	c.mu.RLock()
	data := c.data
	if r.URL.Path == "/api/tle" {
		data = c.station
	}
	c.mu.RUnlock()
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("Cache-Control", "public, max-age=300")
	io.WriteString(w, data)
}

func download(url string) ([]byte, error) {
	client := http.Client{Timeout: 45 * time.Second}
	res, err := client.Get(url)
	if err != nil {
		return nil, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		body, _ := io.ReadAll(io.LimitReader(res.Body, 2048))
		detail := strings.Join(strings.Fields(string(body)), " ")
		if detail != "" && !strings.Contains(detail, "<") {
			return nil, fmt.Errorf("HTTP %s · %.240s", res.Status, detail)
		}
		return nil, fmt.Errorf("HTTP %s", res.Status)
	}
	const maxSize = 16 << 20
	data, err := io.ReadAll(io.LimitReader(res.Body, maxSize+1))
	if len(data) > maxSize {
		return nil, fmt.Errorf("catalogue exceeds size limit")
	}
	return data, err
}

func (c *cache) setReport(report refreshReport) {
	c.mu.Lock()
	c.report = report
	c.mu.Unlock()
	if c.dir != "" {
		b, err := json.Marshal(report)
		if err == nil {
			err = writeCache(c.dir, "refresh.json", string(b))
		}
		if err != nil {
			log.Println("Cannot save refresh report", err)
		}
	}
}

func (c *cache) update(get func(string) ([]byte, error)) {
	report := refreshReport{Started: time.Now().UTC(), Status: "In progress"}
	c.setReport(report)
	report.Status = "Failed"
	providers := map[string]string{primary: "CelesTrak", mirror: "Caelo Works mirror", satnogs: "SatNOGS"}
	fail := func(url, detail string) {
		message := providers[url] + " · " + detail
		log.Println(message)
		report.Errors = append(report.Errors, message)
	}
	for _, url := range []string{primary, mirror, satnogs} {
		data, err := get(url)
		if err != nil {
			fail(url, err.Error())
			continue
		}
		now := time.Now().UTC()
		if url == satnogs {
			var feed []struct{ TLE1, TLE2 string }
			if err := json.Unmarshal(data, &feed); err != nil {
				fail(url, "Invalid response · "+err.Error())
				continue
			}
			count, matched := 0, 0
			for _, entry := range feed {
				r := record{"SatNOGS", entry.TLE1, entry.TLE2}
				if !r.valid() {
					continue
				}
				old, ok := c.rows[r.id()]
				if !ok {
					continue
				}
				matched++
				if r.epoch() > old.epoch() {
					r.name = old.name
					c.rows[r.id()] = r
					c.origins[r.id()] = origin{"SatNOGS", &now, r.epoch()}
					count++
				}
			}
			if matched == 0 {
				fail(url, "No matching valid records")
			} else if report.Status == "Failed" {
				report.Status = "Partial · SatNOGS"
			}
			log.Printf("SatNOGS refreshed %d orbital records", count)
			continue
		}
		incoming := parse(string(data))
		if incoming[iss].name == "" || len(incoming) < len(c.rows)*9/10 {
			fail(url, "Invalid or incomplete catalogue")
			continue
		}
		provider := providers[url]
		report.Status = "Successful"
		if url == mirror {
			report.Status = "Successful via mirror"
		}
		for id, r := range incoming {
			if old, ok := c.rows[id]; !ok || r.epoch() > old.epoch() {
				c.origins[id] = origin{provider, &now, r.epoch()}
			}
		}
		c.rows.merge(incoming, url == primary)
		for id := range c.origins {
			if _, ok := c.rows[id]; !ok {
				delete(c.origins, id)
			}
		}
		log.Printf("Loaded %d orbital records from %s", len(incoming), url)
		if url == primary {
			break
		}
	}
	c.publish()
	c.setReport(report)
	if c.dir != "" {
		if err := c.save(); err != nil {
			log.Println("Cannot save satellite cache:", err)
		}
	}
}

func (c *cache) save() error {
	b, err := json.Marshal(c.origins)
	if err != nil {
		return err
	}
	if err = writeCache(c.dir, "origins.json", string(b)); err != nil {
		return err
	}
	return writeCache(c.dir, "active.tle", c.data)
}
func writeCache(dir, name, data string) error {
	f, err := os.CreateTemp(dir, "active-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(f.Name())
	_, err = f.WriteString(data)
	closeErr := f.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	return os.Rename(f.Name(), filepath.Join(dir, name))
}

// Record attempts before contacting CelesTrak, including failures and restarts.
func (c *cache) nextAttempt() time.Duration {
	if c.dir == "" {
		return 0
	}
	path := filepath.Join(c.dir, "last-attempt")
	if info, err := os.Stat(path); err == nil {
		if wait := interval - time.Since(info.ModTime()); wait > 0 && wait <= interval {
			return wait
		}
	}
	if err := os.WriteFile(path, []byte("active\n"), 0600); err != nil {
		log.Println(err)
	}
	return 0
}

func (c *cache) refresh() {
	for {
		wait := c.nextAttempt()
		due := time.Now().UTC().Add(wait)
		if wait == 0 {
			due = due.Add(interval)
		}
		c.mu.Lock()
		c.next = due
		c.mu.Unlock()
		if wait > 0 {
			time.Sleep(wait)
			continue
		}
		c.update(download)
		if err := c.refreshV3(download); err != nil {
			log.Println("Starlink V3 refresh:", err)
		}
		time.Sleep(time.Until(due))
	}
}

// Starlink V3 uses six-digit catalogue numbers and temporary SpaceX IDs.
// Keep the full OMM rows separate from the fixed-width TLE cache.
const v3URL = "https://celestrak.org/NORAD/elements/supplemental/sup-gp.php?FILE=starlink&FORMAT=json"

func (c *cache) refreshV3(get func(string) ([]byte, error)) error {
	data, err := get(v3URL)
	if err != nil {
		return err
	}
	var feed []json.RawMessage
	if err := json.Unmarshal(data, &feed); err != nil {
		return err
	}
	var rows []json.RawMessage
	for _, row := range feed {
		var satellite struct {
			Launch string `json:"OBJECT_ID"`
			Name   string `json:"OBJECT_NAME"`
		}
		if json.Unmarshal(row, &satellite) != nil || !strings.HasPrefix(satellite.Name, "STARLINK-4") {
			continue
		}
		switch strings.TrimRight(satellite.Launch, "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
		case "2026-225", "2026-256", "2026-292":
			rows = append(rows, row)
		}
	}
	if len(rows) == 0 {
		return fmt.Errorf("no Starlink V3 elements")
	}
	filtered, err := json.Marshal(rows)
	if err != nil {
		return err
	}
	c.mu.Lock()
	c.v3 = string(filtered)
	c.mu.Unlock()
	if c.dir != "" {
		return writeCache(c.dir, "starlink-v3.json", string(filtered))
	}
	return nil
}

func (c *cache) serveV3(w http.ResponseWriter, r *http.Request) {
	c.mu.RLock()
	data := c.v3
	c.mu.RUnlock()
	if data == "" {
		data = "[]"
	} // The viewer includes an offline snapshot.
	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "public, max-age=300")
	io.WriteString(w, data)
}
