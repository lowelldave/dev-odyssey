import type { Tutorial } from '../../types';

export const RUST: Record<string, Tutorial> = {
  'rust/ownership': {
    goal: 'Understand ownership and borrowing, so that the compiler becomes a helper instead of an obstacle.',
    steps: [
      {
        title: 'Cargo and variables',
        body: `\`cargo\` builds, runs, tests and fetches packages. \`cargo clippy\` is a linter that suggests improvements.

Variables are immutable by default. Changing one without \`mut\` is a compile error. \`vec![1, 2, 3]\` creates a vector, the growing list.`,
        code: {
          lang: 'rust',
          caption: 'src/main.rs',
          src: `// cargo new quest && cd quest && cargo run
fn main() {
    let x = 5;
    // x = 6;              // error: x is immutable
    let mut gold = 10;
    gold += 5;
    let items = vec![1, 2, 3];
    println!("{x} {gold} {}", items.len());
}
// cargo test    cargo clippy`,
        },
      },
      {
        title: 'Ownership and moves',
        body: `Every value has one owner. When the owner goes out of scope, the value is dropped and its memory freed. There is no garbage collector.

Assigning a \`String\` moves it: the old name cannot be used any more. Simple types such as integers implement \`Copy\`, so they are copied instead. \`.clone()\` makes a deep copy on purpose.`,
        code: {
          lang: 'rust',
          src: `let s1 = String::from("a");
let s2 = s1;
// println!("{s1}");      // error: s1 was moved
let s3 = s2.clone();      // both are valid

let a = 5;
let b = a;
println!("{a} {b}");      // fine: integers are copied`,
        },
      },
      {
        title: 'Borrowing',
        body: `Often a function only needs to look at a value. Pass a reference: \`&v\` to read, \`&mut v\` to change it without taking ownership.

The rule: at any time, either many immutable references or exactly one mutable reference. This stops data races and surprises at compile time.

\`String\` is an owned text that can grow. \`&str\` is a borrowed view of text. Take \`&str\` as a parameter, and both work.`,
        code: {
          lang: 'rust',
          src: `fn shout(text: &str) -> String { text.to_uppercase() }
fn add_item(bag: &mut Vec<String>, item: &str) { bag.push(item.to_string()); }

let mut bag = vec![];
add_item(&mut bag, "potion");
println!("{} {:?}", shout("hi"), bag);     // HI ["potion"]`,
        },
        tryIt: 'Write a function that takes `&[i32]` and returns the largest number, without taking ownership.',
      },
      {
        title: 'Lifetimes',
        body: `A reference must never outlive the data it points to. The borrow checker proves that when compiling, so dangling references cannot happen.

Usually it works this out alone. When a function returns a reference that could come from either of two inputs, you name the relation: the result lives no longer than the inputs.`,
        code: {
          lang: 'rust',
          src: `fn longest<'a>(x: &'a str, y: &'a str) -> &'a str {
    if x.len() > y.len() { x } else { y }
}`,
        },
      },
      {
        title: 'Option and Result',
        body: `Rust has no null and no exceptions. \`Option<T>\` is \`Some(value)\` or \`None\`. \`Result<T, E>\` is \`Ok(value)\` or \`Err(error)\`.

\`match\` must handle every variant. \`?\` is the shortcut for errors: it unwraps an \`Ok\`, or returns early with the error. \`unwrap()\` panics on \`None\` or \`Err\`, so keep it for tests and examples.`,
        code: {
          lang: 'rust',
          src: `fn read_name(path: &str) -> Result<String, std::io::Error> {
    let text = std::fs::read_to_string(path)?;
    Ok(text.trim().to_string())
}

match bag.first() {
    Some(item) => println!("first: {item}"),
    None => println!("empty bag"),
}
let level: i32 = "7".parse().unwrap_or(1);`,
        },
      },
      {
        title: 'Smart pointers',
        body: `- \`Box<T>\` puts a value on the heap, with a single owner.
- \`Rc<T>\` lets several parts of one thread own a value, by counting references.
- \`Arc<T>\` is the same, but safe to share between threads. Combine it with a \`Mutex\` to change the value.`,
        code: {
          lang: 'rust',
          src: `use std::sync::{Arc, Mutex};
use std::thread;

let total = Arc::new(Mutex::new(0));
let handles: Vec<_> = (0..4).map(|_| {
    let total = Arc::clone(&total);
    thread::spawn(move || *total.lock().unwrap() += 1)
}).collect();
for h in handles { h.join().unwrap(); }
println!("{}", *total.lock().unwrap());      // 4`,
        },
      },
    ],
    mistakes: [
      'Adding `.clone()` everywhere instead of borrowing.',
      'Using `unwrap()` on input that can fail.',
      'Taking `String` as a parameter when `&str` is enough.',
    ],
    recap: [
      'One owner per value; assigning moves it, unless the type is `Copy`.',
      'Many `&T` or one `&mut T`, never both.',
      '`Option` replaces null and `Result` replaces exceptions; `?` passes errors on.',
      '`Box` for the heap, `Rc` for sharing in one thread, `Arc` across threads.',
    ],
  },
  'rust/async-rust': {
    goal: 'Build an async JSON API with Axum, Tokio and SQLx.',
    steps: [
      {
        title: 'Futures and Tokio',
        body: `Calling an \`async fn\` does nothing yet. It returns a Future, which only runs when it is awaited. Rust has no built-in runtime, so you choose one, and Tokio is the most used. \`#[tokio::main]\` starts it and runs your async \`main\`.

\`tokio::spawn\` runs a task in the background and returns a \`JoinHandle\` that you can await.`,
        code: {
          lang: 'rust',
          src: `#[tokio::main]
async fn main() {
    let task = tokio::spawn(async {
        tokio::time::sleep(std::time::Duration::from_secs(1)).await;
        42
    });
    println!("{}", task.await.unwrap());
}`,
        },
      },
      {
        title: 'Do not block the executor',
        body: `A few threads run thousands of tasks. \`std::thread::sleep\` or a long calculation stops one of those threads, and all the tasks on it.

- To wait, use \`tokio::time::sleep\`.
- For CPU-heavy or blocking code, use \`tokio::task::spawn_blocking\`.
- To hold a lock across an \`.await\`, use \`tokio::sync::Mutex\`. For short locks without \`.await\`, the standard one is better.`,
        code: {
          lang: 'rust',
          src: `let hash = tokio::task::spawn_blocking(move || hash_password(&password))
    .await
    .unwrap();`,
        },
      },
      {
        title: 'Routes and extractors',
        body: `In Axum, a router connects paths to handlers. A handler's parameters are extractors, which pull data out of the request: \`Path\`, \`Query\`, \`Json\`. Since Axum 0.8, a path parameter is written \`/items/{id}\`.

\`Json<T>\` reads the body, and the body can be read only once, so it must be the last parameter. A handler may return anything that implements \`IntoResponse\`: text, JSON, or a status with a body.`,
        code: {
          lang: 'rust',
          src: `use axum::{extract::Path, http::StatusCode, routing::get, Json, Router};

async fn show(Path(id): Path<u32>) -> String { format!("item {id}") }

async fn create(Json(input): Json<NewItem>) -> (StatusCode, Json<Item>) {
    (StatusCode::CREATED, Json(Item { id: 1, name: input.name }))
}

let app = Router::new()
    .route("/items", get(list).post(create))
    .route("/items/{id}", get(show));
let listener = tokio::net::TcpListener::bind("0.0.0.0:3000").await.unwrap();
axum::serve(listener, app).await.unwrap();`,
        },
      },
      {
        title: 'JSON with serde',
        body: 'serde turns Rust values into other formats and back. `#[derive(Serialize, Deserialize)]` writes the code for your type.',
        code: {
          lang: 'rust',
          src: `use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
struct NewItem { name: String }

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct Item { id: i64, name: String }`,
        },
        tryIt: 'Send JSON without `name` to your `POST /items` and see what Axum answers.',
      },
      {
        title: 'State and the database',
        body: `Share things such as a database pool with \`State\`. Put them in a struct and pass it to \`with_state\`. \`PgPool\` is cheap to clone, because it is only a handle to one shared pool.

SQLx checks your SQL when you compile. \`query!\` uses the database at \`DATABASE_URL\`, or metadata saved earlier by \`cargo sqlx prepare\`, which is handy in CI.`,
        code: {
          lang: 'rust',
          src: `#[derive(Clone)]
struct AppState { db: sqlx::PgPool }

async fn list(State(state): State<AppState>) -> Result<Json<Vec<Item>>, AppError> {
    let items = sqlx::query_as!(Item, "SELECT id, name FROM items ORDER BY id")
        .fetch_all(&state.db)
        .await?;
    Ok(Json(items))
}

let app = Router::new().route("/items", get(list)).with_state(AppState { db });`,
        },
      },
      {
        title: 'Middleware and errors',
        body: `Axum uses Tower middleware. The crate \`tower-http\` has the common ones ready: \`TraceLayer\` for logging, \`CorsLayer\` for CORS.

Define your own error type, so handlers can use \`?\`. \`thiserror\` writes the boilerplate for error enums, and \`IntoResponse\` turns them into an HTTP answer.`,
        code: {
          lang: 'rust',
          src: `#[derive(thiserror::Error, Debug)]
enum AppError {
    #[error("not found")]
    NotFound,
    #[error("database error")]
    Db(#[from] sqlx::Error),
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let status = match self {
            AppError::NotFound => StatusCode::NOT_FOUND,
            AppError::Db(_) => StatusCode::INTERNAL_SERVER_ERROR,
        };
        (status, self.to_string()).into_response()
    }
}
// app.layer(TraceLayer::new_for_http()).layer(CorsLayer::permissive())`,
        },
      },
    ],
    mistakes: [
      'Forgetting `.await`, so nothing happens.',
      'Sleeping or calculating for long in an async handler.',
      'Putting `Json` before other extractors.',
    ],
    recap: [
      'Futures do nothing until awaited; Tokio runs them.',
      'Extractors read the request: `Path`, `Query`, `State`, and `Json` last.',
      'serde handles JSON; SQLx checks SQL at compile time.',
      '`tower-http` provides middleware, and `thiserror` helps with error types.',
    ],
  },
  'rust/wasm': {
    goal: 'Run Rust in the browser for the heavy parts, next to your JavaScript.',
    steps: [
      {
        title: 'What WebAssembly is',
        body: `WebAssembly (WASM) is a portable binary format that browsers run at near-native speed. It runs in a sandbox, with no direct access to the computer, so it is safe to load from the web.

It does not replace JavaScript. The two work together: JavaScript handles the page, and WASM does heavy calculations such as image processing, games, parsers and physics.

There is also a readable text form, called WAT.`,
        code: {
          lang: 'text',
          src: `(module
  (func (export "add") (param i32 i32) (result i32)
    local.get 0
    local.get 1
    i32.add))`,
        },
      },
      {
        title: 'Export a Rust function',
        body: `Core WASM knows only numbers: \`i32\`, \`i64\`, \`f32\`, \`f64\`. \`wasm-bindgen\` adds the glue to pass strings and objects. Put \`#[wasm_bindgen]\` on a function to make it available to JavaScript.

\`wasm-pack\` compiles for the target \`wasm32-unknown-unknown\` and builds a package with the JavaScript and TypeScript files.`,
        code: {
          lang: 'rust',
          caption: 'src/lib.rs',
          src: `// Cargo.toml: [lib] crate-type = ["cdylib"]   and   wasm-bindgen = "0.2"
use wasm_bindgen::prelude::*;

#[wasm_bindgen]
pub fn greet(name: &str) -> String {
    format!("Hello, {name}!")
}
// wasm-pack build --target web`,
        },
      },
      {
        title: 'Use it from JavaScript',
        body: `With \`--target web\`, the package exports an \`init\` function that loads the \`.wasm\` file. Wait for it before calling anything else.

Without a tool, \`WebAssembly.instantiateStreaming\` compiles the file while it downloads. The server must send it as \`application/wasm\`.`,
        code: {
          lang: 'js',
          src: `import init, { greet } from './pkg/quest.js';

await init();
console.log(greet('Ada'));

// without wasm-bindgen
const { instance } = await WebAssembly.instantiateStreaming(fetch('/add.wasm'));
instance.exports.add(2, 3);`,
        },
        tryIt: 'Compile `greet`, load it in a Vite page, and show the result in the document.',
      },
      {
        title: 'Memory, and the cost of crossing',
        body: `A module has linear memory: one long array of bytes that can grow. JavaScript can look into it, which is how large data such as images is shared.

Every call between JavaScript and WASM costs a little, and strings must be copied. So make few, big calls. Pass a whole image once, rather than calling a function for each pixel.`,
        code: {
          lang: 'rust',
          src: `#[wasm_bindgen]
pub fn grayscale(pixels: &mut [u8]) {       // the whole image in one call
    for p in pixels.chunks_exact_mut(4) {
        let avg = ((p[0] as u16 + p[1] as u16 + p[2] as u16) / 3) as u8;
        p[0] = avg; p[1] = avg; p[2] = avg;
    }
}`,
        },
      },
      {
        title: 'Reaching the page',
        body: `WASM cannot touch the DOM directly. It goes through JavaScript glue. The \`web-sys\` crate offers Rust bindings to the browser's APIs, and \`js-sys\` to the built-in JavaScript objects.

Frameworks such as Leptos build on that, so you can write a whole web interface in Rust.`,
        code: {
          lang: 'rust',
          src: `#[wasm_bindgen(start)]
pub fn start() {
    let document = web_sys::window().unwrap().document().unwrap();
    let p = document.create_element("p").unwrap();
    p.set_text_content(Some("Written by Rust"));
    document.body().unwrap().append_child(&p).unwrap();
}`,
        },
      },
      {
        title: 'Smaller, faster, and beyond the browser',
        body: `Always build in release mode. \`wasm-opt\`, from the Binaryen project, then optimises the file for size and speed; \`wasm-pack\` runs it for you.

WASI is a system interface for running WASM outside the browser, with controlled access to files and the network. It is used for plugins and on servers.

Measure before you switch. For ordinary page logic, JavaScript is fast enough and simpler.`,
        code: {
          lang: 'toml',
          caption: 'Cargo.toml',
          src: `[profile.release]
opt-level = "s"     # optimise for size
lto = true`,
        },
      },
    ],
    mistakes: [
      'Calling a function before `init()` has finished.',
      'Making thousands of tiny calls across the boundary.',
      'Rewriting simple UI code in WASM and expecting it to be faster.',
    ],
    recap: [
      'WASM is a sandboxed binary format that complements JavaScript.',
      '`#[wasm_bindgen]` exports functions; `wasm-pack` builds the package.',
      'Crossing the boundary costs time, so batch the work.',
      '`web-sys` reaches browser APIs; WASI runs WASM outside the browser.',
    ],
  },
};
