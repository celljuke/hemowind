// A status page. The templates and the CSS are inside the program, so it is one file to copy.
package main

import (
	"embed"
	"html/template"
	"log"
	"net/http"
)

//go:embed templates static
var files embed.FS

var pages = template.Must(template.ParseFS(files, "templates/*.html"))

type service struct {
	Name string
	Up   bool
}

func main() {
	http.Handle("GET /static/", http.FileServerFS(files))
	http.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		services := []service{{"Website", true}, {"Search", true}, {"Email", false}}
		if err := pages.ExecuteTemplate(w, "index.html", services); err != nil {
			log.Print(err)
		}
	})
	log.Print("Open http://localhost:8080")
	log.Fatal(http.ListenAndServe("localhost:8080", nil))
}
