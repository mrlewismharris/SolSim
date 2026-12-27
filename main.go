package main

import (
	"flag"
	"log"
	"net/http"
	"os"
	"path/filepath"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "HTTP listen address")
	flag.Parse()
	var dir string
	if base, err := os.UserCacheDir(); err == nil {
		dir = filepath.Join(base, "orbit-solar-system")
		if err = os.MkdirAll(dir, 0700); err != nil {
			log.Println(err)
			dir = ""
		}
	}
	cache := newCache(dir)
	go cache.refresh()
	http.HandleFunc("/api/satellites", cache.serve)
	http.HandleFunc("/api/tle", cache.serve)
	http.HandleFunc("/api/starlink-v3", cache.serveV3)
	http.HandleFunc("/api/orbit-info", cache.info)
	http.HandleFunc("GET /api/launches", newLaunchCache(dir).serve)
	http.Handle("/", http.FileServer(http.Dir("dist")))
	log.Println("SolSim running at http://" + *addr)
	log.Fatal(http.ListenAndServe(*addr, nil))
}
