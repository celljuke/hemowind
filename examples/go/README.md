# Go

A status page. `go build` puts the templates and the CSS into the program.

```sh
hemowind -i app.css -o static/app.css
go run .
```

Then open http://localhost:8080. The files are inside the program, so after a change run both commands again.
