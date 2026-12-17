package main

import (
	_ "embed"
	"flag"
	"io"
	"log"
	"net/http"
	"strings"
	"sync"
	"time"
)

//go:embed fallback.txt
var elements string
var mu sync.RWMutex

func refresh() {
	client := http.Client{Timeout: 10 * time.Second}
	for {
		delay := 15 * time.Minute
		res, err := client.Get("https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=TLE")
		if err == nil {
			body, _ := io.ReadAll(io.LimitReader(res.Body, 1024))
			res.Body.Close()
			lines := strings.Split(strings.TrimSpace(string(body)), "\n")
			if res.StatusCode == 200 && len(lines) == 3 && strings.HasPrefix(lines[1], "1 25544") && strings.HasPrefix(lines[2], "2 25544") && len(lines[2]) >= 69 {
				mu.Lock()
				elements = string(body)
				mu.Unlock()
				delay = 2 * time.Hour
			} else {
				log.Println("Invalid orbital update", res.Status)
			}
		} else {
			log.Println(err)
		}
		time.Sleep(delay)
	}
}
func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "HTTP listen address")
	flag.Parse()
	go refresh()
	http.HandleFunc("/api/tle", func(w http.ResponseWriter, r *http.Request) {
		mu.RLock()
		defer mu.RUnlock()
		w.Header().Set("Cache-Control", "no-store")
		io.WriteString(w, elements)
	})
	http.Handle("/", http.FileServer(http.Dir("dist")))
	log.Println("Orbit running at http://" + *addr)
	log.Fatal(http.ListenAndServe(*addr, nil))
}
