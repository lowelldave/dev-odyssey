import type { Tutorial } from '../../types';

export const GO: Record<string, Tutorial> = {
  'go/go-basics': {
    goal: 'Write small, clear Go programs: types, slices, maps, methods, interfaces and errors.',
    steps: [
      {
        title: 'Modules and tools',
        body: `\`go mod init\` starts a module, which is a project with its dependencies. \`go run\` compiles and runs, and \`go build\` produces a single static binary that you can copy to a server.

\`gofmt\` (or \`go fmt\`) formats code in the one standard style. \`go test\` runs the files that end in \`_test.go\`. The compiler is strict: an unused variable or import is an error.`,
        code: {
          lang: 'go',
          caption: 'main.go',
          src: `// go mod init example.com/quest
package main

import "fmt"

func main() {
	fmt.Println("Hello, Go")
}
// go run .    go build    go fmt ./...    go test ./...`,
        },
      },
      {
        title: 'Variables and zero values',
        body: `\`:=\` declares and infers the type, and works only inside functions. At package level, use \`var\`.

A variable without a value is never undefined. It has a zero value: \`0\`, an empty string, \`false\`, or \`nil\` for pointers, slices and maps.

There is one loop keyword, \`for\`. With only a condition, it behaves like a while loop.`,
        code: {
          lang: 'go',
          src: `var count int      // 0
var name string    // ""
x := 5

for i := 0; i < 3; i++ { fmt.Println(i) }
for x < 10 { x++ }                       // while
for i, word := range []string{"a", "b"} { fmt.Println(i, word) }`,
        },
      },
      {
        title: 'Slices and maps',
        body: `A slice is a growing list. \`append\` may move it to a bigger block of memory, so it returns the slice: always assign the result.

Reading a missing key from a map gives the zero value. The second result tells you whether the key was there. Writing to a map that was never created panics, so use \`make\` or a literal.`,
        code: {
          lang: 'go',
          src: `s := []int{1, 2, 3}
s = append(s, 4)

ages := map[string]int{"Ada": 36}
v, ok := ages["Bob"]         // 0, false

var m map[string]int         // nil
m["a"] = 1                   // panic
m = make(map[string]int)     // fine now`,
        },
      },
      {
        title: 'Structs, methods and interfaces',
        body: `Go has no classes. You define a struct and give it methods. Use a pointer receiver (\`*Counter\`) when the method changes the struct; otherwise it changes a copy.

Names that start with an uppercase letter are exported, so other packages can use them.

An interface lists methods. A type satisfies it implicitly, just by having them. \`any\` is another name for \`interface{}\`, which every type satisfies.`,
        code: {
          lang: 'go',
          src: `type Counter struct{ n int }

func (c *Counter) Inc()           { c.n++ }
func (c Counter) String() string  { return fmt.Sprint("count: ", c.n) }

type Stringer interface{ String() string }

var s Stringer = Counter{n: 2}    // no "implements" needed`,
        },
      },
      {
        title: 'Errors are values',
        body: `Functions can return several values, and the last one is often an \`error\`. Check it right away. Add context with \`fmt.Errorf\` and \`%w\`, which wraps the original, so that \`errors.Is\` can still find it.

\`defer\` runs a call when the surrounding function returns. It is ideal for cleaning up.`,
        code: {
          lang: 'go',
          src: `func readConfig(path string) ([]byte, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, fmt.Errorf("read config: %w", err)
	}
	defer f.Close()
	return io.ReadAll(f)
}

if _, err := readConfig("app.json"); errors.Is(err, os.ErrNotExist) {
	fmt.Println("no config, using defaults")
}`,
        },
        tryIt: 'Write `divide(a, b int) (int, error)` that returns an error when `b` is 0.',
      },
      {
        title: 'Generics and tests',
        body: `Since Go 1.18, functions and types can have type parameters, written in square brackets.

Go programmers like table tests: a list of cases and one loop.`,
        code: {
          lang: 'go',
          caption: 'math_test.go',
          src: `func Max[T cmp.Ordered](a, b T) T {
	if a > b { return a }
	return b
}

func TestMax(t *testing.T) {
	cases := []struct{ a, b, want int }{{1, 2, 2}, {5, 3, 5}, {-1, -2, -1}}
	for _, c := range cases {
		if got := Max(c.a, c.b); got != c.want {
			t.Errorf("Max(%d, %d) = %d, want %d", c.a, c.b, got, c.want)
		}
	}
}`,
        },
      },
    ],
    mistakes: [
      'Calling `append` without assigning the result.',
      'Writing to a nil map.',
      'Ignoring an error with `_`.',
    ],
    recap: [
      'Every variable has a zero value, and `:=` works only in functions.',
      'Errors are returned values: check them, and wrap with `%w`.',
      'Interfaces are satisfied implicitly.',
      'Uppercase names are exported; pointer receivers change the original.',
    ],
  },
  'go/concurrency': {
    goal: 'Do many things at once without races, deadlocks or leaks.',
    steps: [
      {
        title: 'Goroutines and WaitGroups',
        body: `\`go f()\` starts \`f\` in a goroutine, a very light thread. The program ends when \`main\` returns, whether the goroutines are finished or not. A \`sync.WaitGroup\` waits for them.

Call \`wg.Add(1)\` before you start the goroutine. Inside it, \`Wait\` might run first. Since Go 1.22, each loop iteration has its own copy of the loop variable.`,
        code: {
          lang: 'go',
          src: `var wg sync.WaitGroup
for i := 0; i < 3; i++ {
	wg.Add(1)
	go func() {
		defer wg.Done()
		fmt.Println("worker", i)
	}()
}
wg.Wait()`,
        },
      },
      {
        title: 'Channels',
        body: `Channels pass values between goroutines. A send on an unbuffered channel blocks until someone receives, so it also synchronises them. \`make(chan int, 3)\` holds up to three values before a sender blocks.

If every goroutine is waiting, the runtime reports a deadlock and stops the program. That happens when \`main\` sends on a channel nobody reads.

In a parameter, \`<-chan int\` allows only receiving and \`chan<- int\` only sending.`,
        code: {
          lang: 'go',
          src: `func produce(out chan<- int) {
	for i := 1; i <= 3; i++ {
		out <- i
	}
	close(out)                 // the sender closes
}

func main() {
	ch := make(chan int)
	go produce(ch)
	for n := range ch {        // ends when ch is closed
		fmt.Println(n)
	}
}`,
        },
      },
      {
        title: 'Closing and select',
        body: `The sender closes a channel when no more values will come. Receiving from a closed channel returns the zero value at once, with \`ok\` set to false. Sending on a closed channel panics.

\`select\` waits on several channel operations and runs one that is ready.`,
        code: {
          lang: 'go',
          src: `v, ok := <-ch          // ok is false when ch is closed and empty

select {
case msg := <-messages:
	fmt.Println(msg)
case <-time.After(2 * time.Second):
	fmt.Println("nothing for two seconds")
}`,
        },
      },
      {
        title: 'Shared data',
        body: `"Do not communicate by sharing memory; share memory by communicating." Prefer channels for handing work over. For a simple shared value, a mutex is fine: lock, and defer the unlock at once, so you can never forget it.

\`sync.Once\` runs a function exactly once, even when many goroutines call it.

Two goroutines that touch the same data without protection are a data race. \`go test -race\` finds them.`,
        code: {
          lang: 'go',
          src: `type Counter struct {
	mu sync.Mutex
	n  map[string]int
}

func (c *Counter) Inc(key string) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.n[key]++
}`,
        },
        tryIt: 'Remove the mutex, increment from 100 goroutines, and run the test with `-race`.',
      },
      {
        title: 'Context: stopping in time',
        body: `\`context.Context\` carries cancellation and deadlines through your calls. It is the first parameter by convention. \`ctx.Done()\` is a channel that closes when the context is cancelled or times out.

Always call the \`cancel\` function, usually with \`defer\`, to free its resources.`,
        code: {
          lang: 'go',
          src: `ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
defer cancel()

req, _ := http.NewRequestWithContext(ctx, "GET", url, nil)
res, err := http.DefaultClient.Do(req)    // gives up after two seconds`,
        },
      },
      {
        title: 'Errors and leaks',
        body: `A WaitGroup does not collect errors. \`errgroup.Group\` from \`golang.org/x/sync\` does: it returns the first error and can cancel the rest.

A goroutine leak is a goroutine that waits forever, so its memory is never freed. Make sure each one has a way to end: a closed channel or a cancelled context.`,
        code: {
          lang: 'go',
          src: `g, ctx := errgroup.WithContext(ctx)
for _, url := range urls {
	g.Go(func() error { return fetch(ctx, url) })
}
if err := g.Wait(); err != nil {
	log.Println("one failed, the others were cancelled:", err)
}`,
        },
      },
    ],
    mistakes: [
      'Calling `wg.Add(1)` inside the goroutine.',
      'Closing a channel from the receiving side.',
      'Starting goroutines that have no way to stop.',
    ],
    recap: [
      '`go f()` starts a goroutine; a WaitGroup waits for it.',
      'Unbuffered channels block until both sides are ready; the sender closes.',
      'Lock and `defer` unlock, and test with `-race`.',
      'A context carries timeouts and cancellation; always call `cancel`.',
    ],
  },
  'go/go-web': {
    goal: 'Build an HTTP service with the standard library that shuts down cleanly and talks to Postgres.',
    steps: [
      {
        title: 'Routes',
        body: `\`net/http\` is ready for production. Since Go 1.22, the built-in \`ServeMux\` understands methods and wildcards: \`"GET /items/{id}"\`. Read the value with \`r.PathValue("id")\`.

Routers such as chi and Gin add conveniences, especially for middleware, but you can start without one.`,
        code: {
          lang: 'go',
          src: `mux := http.NewServeMux()
mux.HandleFunc("GET /items/{id}", func(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	fmt.Fprintln(w, "item", id)
})
log.Fatal(http.ListenAndServe(":8080", mux))`,
        },
      },
      {
        title: 'JSON in, JSON out',
        body: `Decode the body into a struct with \`json.NewDecoder(r.Body).Decode(&v)\`, and check the error. The tags in backticks set the JSON names.

Set headers before \`WriteHeader\`. That call sends them, and later changes are ignored. After creating something, answer \`201 Created\`.`,
        code: {
          lang: 'go',
          src: `type Item struct {
	ID   int    \`json:"id"\`
	Name string \`json:"name"\`
}

func createItem(w http.ResponseWriter, r *http.Request) {
	var item Item
	if err := json.NewDecoder(r.Body).Decode(&item); err != nil {
		http.Error(w, "invalid JSON", http.StatusBadRequest)
		return
	}
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(item)
}`,
        },
      },
      {
        title: 'Middleware and logging',
        body: `Middleware is a function that takes a handler and returns a new one. Wrap your mux with it.

\`log/slog\` is the standard library's structured logger. It writes a message with key-value pairs, which tools can search.`,
        code: {
          lang: 'go',
          src: `func logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		slog.Info("request", "method", r.Method, "path", r.URL.Path, "took", time.Since(start))
	})
}

handler := logging(mux)
slog.Info("user created", "id", 42)`,
        },
      },
      {
        title: 'The database',
        body: `Use a pool such as \`pgxpool\`: it reuses connections, and many handlers can use it at once. Pass user input through placeholders such as \`$1\`, never by building the SQL string.

Pass \`r.Context()\` on. It is cancelled when the client disconnects, so the query stops too.

sqlc turns it around: write queries in \`.sql\` files, run \`sqlc generate\`, and get type-safe Go functions.`,
        code: {
          lang: 'go',
          src: `pool, err := pgxpool.New(ctx, os.Getenv("DATABASE_URL"))

var name string
err = pool.QueryRow(r.Context(), "SELECT name FROM items WHERE id = $1", id).Scan(&name)

// queries.sql for sqlc:
//   -- name: GetItem :one
//   SELECT id, name FROM items WHERE id = $1;`,
        },
      },
      {
        title: 'Timeouts and graceful shutdown',
        body: `Set timeouts on the server. Without them, slow or stalled clients can hold connections open until you run out.

Graceful shutdown means finishing the requests in progress before exiting. \`signal.NotifyContext\` gives a context that is cancelled when the process receives Ctrl+C or SIGTERM, and \`srv.Shutdown\` then waits for the rest.`,
        code: {
          lang: 'go',
          src: `srv := &http.Server{Addr: ":8080", Handler: handler, ReadHeaderTimeout: 5 * time.Second}

ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
defer stop()
go func() { _ = srv.ListenAndServe() }()

<-ctx.Done()
shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
defer cancel()
_ = srv.Shutdown(shutdownCtx)`,
        },
        tryIt: 'Add a handler that sleeps for five seconds, call it, press Ctrl+C at once, and check that the answer still arrives.',
      },
      {
        title: 'Testing and shipping',
        body: `\`httptest\` gives you a fake request and a recorder, so handlers can be tested without a server.

For a small image, build a static binary in one stage and copy it into a minimal one.`,
        code: {
          lang: 'dockerfile',
          caption: 'Dockerfile',
          src: `FROM golang:1.23 AS build
WORKDIR /src
COPY . .
RUN CGO_ENABLED=0 go build -o /app .

FROM gcr.io/distroless/static
COPY --from=build /app /app
CMD ["/app"]

# in a test:
#   rec := httptest.NewRecorder()
#   mux.ServeHTTP(rec, httptest.NewRequest("GET", "/items/1", nil))
#   if rec.Code != 200 { t.Fatal(rec.Code) }`,
        },
      },
    ],
    mistakes: [
      'Setting headers after `WriteHeader`.',
      'Running a server without timeouts.',
      'Building SQL with `fmt.Sprintf`.',
    ],
    recap: [
      'The standard mux handles methods and `{id}` wildcards.',
      'Middleware has the shape `func(http.Handler) http.Handler`.',
      `Use a connection pool, placeholders and the request's context.`,
      'Set timeouts and shut down gracefully.',
    ],
  },
};
