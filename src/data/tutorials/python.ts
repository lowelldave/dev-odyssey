import type { Tutorial } from '../../types';

export const PYTHON: Record<string, Tutorial> = {
  'python/py-basics': {
    goal: 'Read and write everyday Python: its data structures, comprehensions, functions, files and project setup.',
    steps: [
      {
        title: 'Style and strings',
        body: `Indentation is part of the language: it defines blocks, where other languages use braces. Names are written in \`snake_case\`. PEP 8 is the official style guide.

f-strings put expressions in text. Slices take part of a sequence: \`text[1:4]\` starts at index 1 and stops before 4. \`join\` glues a list together, and is called on the separator.

\`None\` is Python's \`null\`.`,
        code: {
          lang: 'python',
          src: `name = "Ada"
print(f"Hi {name.upper()}")     # Hi ADA
print("hello"[1:4])             # ell
print("-".join(["a", "b"]))     # a-b

if name is not None:
    print("we have a name")`,
        },
      },
      {
        title: 'Four collections',
        body: `- \`list\`: ordered and changeable, \`[1, 2]\`.
- \`tuple\`: ordered and immutable, \`(1, 2)\`.
- \`dict\`: keys and values, \`{"a": 1}\`.
- \`set\`: unique values, \`{1, 2}\`. An empty one is \`set()\`, because \`{}\` is an empty dict.

\`d["b"]\` raises an error if the key is missing, while \`d.get("b")\` returns \`None\`. Empty collections, \`0\`, \`""\` and \`None\` are all falsy.`,
        code: {
          lang: 'python',
          src: `len({1, 2, 2, 3})        # 3: duplicates disappear
{"a": 1}.get("b")        # None
{"a": 1}.get("b", 0)     # 0

items = []
if not items:
    print("nothing here")`,
        },
      },
      {
        title: 'Loops and comprehensions',
        body: '`range(start, stop, step)` stops before `stop`. A comprehension builds a collection in one line: what to keep, where it comes from, and an optional condition.',
        code: {
          lang: 'python',
          src: `list(range(2, 10, 3))                     # [2, 5, 8]

[x for x in range(5) if x % 2 == 0]       # [0, 2, 4]
{w: len(w) for w in ["hi", "hey"]}        # {"hi": 2, "hey": 3}

for index, word in enumerate(["hi", "hey"]):
    print(index, word)`,
        },
        tryIt: 'Given a list of words, build a dict of word lengths, but only for words longer than three letters.',
      },
      {
        title: 'Functions and their traps',
        body: `Extra positional arguments arrive in \`*args\` as a tuple, and extra named ones in \`**kwargs\` as a dict.

A default value is created once, when the function is defined. With \`items=[]\`, every call shares the same list. Use \`None\` and create the list inside.

\`==\` compares values, while \`is\` asks whether two names refer to the same object. Use \`is\` for \`None\`.`,
        code: {
          lang: 'python',
          src: `def add(x, items=None):
    if items is None:
        items = []
    items.append(x)
    return items

def total(*args):
    return sum(args)      # args is a tuple

[1] == [1]    # True
[1] is [1]    # False: two objects`,
        },
      },
      {
        title: 'Files and errors',
        body: '`with` closes the file for you, even when something goes wrong inside. Catch only the exceptions you expect.',
        code: {
          lang: 'python',
          src: `from pathlib import Path

try:
    with open("quests.txt", encoding="utf-8") as f:
        lines = [line.strip() for line in f]
except FileNotFoundError:
    lines = []

Path("copy.txt").write_text("\\n".join(lines), encoding="utf-8")`,
        },
      },
      {
        title: 'Projects and type hints',
        body: `Each project needs its own versions of packages. A virtual environment keeps them apart. \`venv\` ships with Python; tools such as \`uv\` and Poetry do this and more.

Type hints describe what a function expects. Python does not check them when the program runs. A checker such as mypy or pyright does, in your editor and in CI.`,
        code: {
          lang: 'shell',
          src: `python -m venv .venv
source .venv/bin/activate        # Windows: .venv\\Scripts\\activate
pip install requests mypy
pip freeze > requirements.txt
mypy app.py`,
        },
      },
    ],
    mistakes: [
      'Using a list or dict as a default argument.',
      'Writing `{}` for an empty set.',
      'Installing packages globally instead of in a virtual environment.',
    ],
    recap: [
      'Lists change, tuples do not; dicts map keys to values, sets hold unique ones.',
      'Comprehensions build collections from a loop and a condition.',
      'Use `is` only for identity, such as `is None`.',
      'One virtual environment per project, and type hints checked by mypy or pyright.',
    ],
  },
  'python/fastapi': {
    goal: 'Build a typed, validated API that documents itself.',
    steps: [
      {
        title: 'First endpoint',
        body: `A FastAPI app is a Python object with functions attached to paths. \`uvicorn\` runs it. In \`main:app\`, \`main\` is the file \`main.py\` and \`app\` is the object inside it.

Open \`/docs\` for interactive documentation. The raw OpenAPI schema is at \`/openapi.json\`.`,
        code: {
          lang: 'python',
          caption: 'main.py',
          src: `# pip install "fastapi[standard]"
from fastapi import FastAPI

app = FastAPI()

@app.get("/hello")
def hello():
    return {"message": "Hello"}

# uvicorn main:app --reload`,
        },
      },
      {
        title: 'Parameters come from type hints',
        body: `A name that appears in the path is a path parameter. Other simple parameters come from the query string, and a default makes them optional.

FastAPI converts and checks the values. A request to \`/items/abc\`, where \`item_id\` is an \`int\`, gets a 422 response with the details. Your function is not called.`,
        code: {
          lang: 'python',
          src: `@app.get("/items/{item_id}")
def read_item(item_id: int):
    return {"id": item_id}

@app.get("/search")
def search(q: str | None = None, limit: int = 10):   # /search?q=x&limit=5
    return {"q": q, "limit": limit}`,
        },
      },
      {
        title: 'Bodies with Pydantic',
        body: `A Pydantic model describes the shape of a JSON body. Annotate a parameter with it, and FastAPI reads and validates the body. \`Field\` adds rules: \`gt=0\` means greater than 0. Outside an endpoint, wrong data raises a \`ValidationError\`.

\`response_model\` filters the answer too, so a password hash cannot slip out. For errors, raise \`HTTPException\`.`,
        code: {
          lang: 'python',
          src: `from fastapi import HTTPException
from pydantic import BaseModel, Field

class ItemIn(BaseModel):
    name: str
    price: float = Field(gt=0)

class ItemOut(ItemIn):
    id: int

@app.post("/items", response_model=ItemOut, status_code=201)
def create_item(item: ItemIn):
    return save(item)

@app.get("/items/{item_id}", response_model=ItemOut)
def get_item(item_id: int):
    if item_id not in db:
        raise HTTPException(status_code=404, detail="Not found")
    return db[item_id]`,
        },
        tryIt: 'Send a negative price from `/docs` and read the 422 answer.',
      },
      {
        title: 'Dependencies',
        body: `\`Depends()\` hands a function's result to your endpoint: a database session, the current user, settings. A dependency with \`yield\` can prepare something before the request and clean up after it.`,
        code: {
          lang: 'python',
          src: `from typing import Annotated
from fastapi import Depends

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@app.get("/users")
def list_users(db: Annotated[Session, Depends(get_db)]):
    return db.query(User).all()`,
        },
      },
      {
        title: 'async or not',
        body: `An \`async def\` endpoint runs on the event loop. Use it with libraries you can \`await\`. Never call something blocking there: \`time.sleep(5)\` stops every other request for five seconds.

A plain \`def\` endpoint runs in a thread pool, so blocking code is fine.

\`BackgroundTasks\` runs small jobs after the response has been sent.`,
        code: {
          lang: 'python',
          src: `from fastapi import BackgroundTasks

@app.get("/weather")
async def weather():
    async with httpx.AsyncClient() as client:
        res = await client.get("https://api.example.com/weather")
    return res.json()

@app.post("/signup")
def signup(email: str, tasks: BackgroundTasks):
    tasks.add_task(send_welcome, email)
    return {"ok": True}`,
        },
      },
      {
        title: 'Growing up: routers, CORS, tests',
        body: `\`APIRouter\` groups related routes in their own file. If a frontend on another origin calls the API, the browser blocks it until you add \`CORSMiddleware\` with the allowed origins.

\`TestClient\` calls the app without starting a server.`,
        code: {
          lang: 'python',
          src: `from fastapi import APIRouter
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

router = APIRouter(prefix="/users", tags=["users"])
app.include_router(router)
app.add_middleware(CORSMiddleware, allow_origins=["https://myapp.com"], allow_methods=["*"])

def test_hello():
    res = TestClient(app).get("/hello")
    assert res.status_code == 200`,
        },
      },
    ],
    mistakes: [
      'Calling blocking code inside `async def`.',
      'Returning a database object with private fields and no `response_model`.',
      'Returning a dict with an error instead of raising `HTTPException`.',
    ],
    recap: [
      'Type hints drive validation, conversion and documentation.',
      'Pydantic models describe what comes in and what goes out.',
      '`Depends` provides sessions and users, with cleanup through `yield`.',
      'Use `async def` only with code you can await.',
    ],
  },
  'python/django': {
    goal: 'Build a database-backed site quickly with the tools Django brings along.',
    steps: [
      {
        title: 'Projects, apps and MTV',
        body: `A project holds the settings. Apps are the parts of it, such as \`blog\` or \`shop\`.

Django calls its pattern Model, Template, View (MTV). The model is the data, the view is the Python function that handles a request, and the template is the HTML.`,
        code: {
          lang: 'shell',
          src: `pip install django
django-admin startproject mysite
cd mysite
python manage.py startapp blog       # then add "blog" to INSTALLED_APPS
python manage.py runserver           # development only`,
        },
      },
      {
        title: 'Models and migrations',
        body: `A model is a class that becomes a table. After changing one, \`makemigrations\` writes a migration file, and \`migrate\` applies the pending ones to the database. Commit the migration files.

\`on_delete=models.CASCADE\` deletes a user's posts when the user is deleted.`,
        code: {
          lang: 'python',
          caption: 'blog/models.py',
          src: `from django.conf import settings
from django.db import models

class Post(models.Model):
    title = models.CharField(max_length=200)
    body = models.TextField()
    published = models.BooleanField(default=False)
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)

    def __str__(self):
        return self.title

# python manage.py makemigrations
# python manage.py migrate`,
        },
      },
      {
        title: 'Querying',
        body: `\`Post.objects.filter(...)\` returns a QuerySet. It is lazy: Django runs the SQL only when you use the result, for example in a loop. So you can add more filters without extra queries.

Reading \`post.author\` inside a loop runs one query per post, which is the N+1 problem. \`select_related("author")\` loads the authors with a join. For many-to-many relations, use \`prefetch_related\`.`,
        code: {
          lang: 'python',
          src: `posts = Post.objects.filter(published=True)      # no query yet
posts = posts.order_by("-id")[:10]

for post in posts.select_related("author"):      # one query
    print(post.title, post.author.username)`,
        },
      },
      {
        title: 'URLs, views and templates',
        body: `\`path("posts/<int:pk>/", …)\` matches \`/posts/5/\` and passes \`pk=5\` as a number. Templates escape \`{{ … }}\` automatically, which protects you from XSS.

A form that posts must contain \`{% csrf_token %}\`. Without it, Django refuses the request, because another site could have sent it.`,
        code: {
          lang: 'python',
          caption: 'blog/views.py',
          src: `from django.shortcuts import get_object_or_404, render

def detail(request, pk):
    post = get_object_or_404(Post, pk=pk, published=True)
    return render(request, "blog/detail.html", {"post": post})

# blog/urls.py
#   path("posts/<int:pk>/", views.detail, name="detail")
# blog/detail.html
#   <h1>{{ post.title }}</h1>
#   <form method="post">{% csrf_token %} ... </form>`,
        },
      },
      {
        title: 'Batteries included',
        body: `The admin site gives you pages for managing your data. Register a model, create an account with \`createsuperuser\`, and open \`/admin\`. Accounts, login and forms are built in too.

For a JSON API, add Django REST Framework (DRF). A \`ModelSerializer\` creates its fields from a model.`,
        code: {
          lang: 'python',
          src: `# blog/admin.py
from django.contrib import admin

@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ["title", "author", "published"]

# blog/serializers.py
from rest_framework import serializers

class PostSerializer(serializers.ModelSerializer):
    class Meta:
        model = Post
        fields = ["id", "title", "body"]`,
        },
        tryIt: 'Register a model, run `python manage.py createsuperuser`, and add three rows in the admin.',
      },
      {
        title: 'Going to production',
        body: `- \`DEBUG = False\`. With \`True\`, error pages show your settings and code.
- \`SECRET_KEY\` comes from an environment variable or secret manager.
- Set \`ALLOWED_HOSTS\`.
- Run \`collectstatic\` to gather static files into \`STATIC_ROOT\`.
- Use a real server such as Gunicorn. \`runserver\` is not built for security or load.`,
        code: {
          lang: 'shell',
          src: `python manage.py check --deploy
python manage.py collectstatic
gunicorn mysite.wsgi`,
        },
      },
    ],
    mistakes: [
      'Changing a model and forgetting `makemigrations`.',
      'Leaving `DEBUG = True` in production.',
      'Looping over related objects without `select_related`.',
    ],
    recap: [
      'Models become tables through `makemigrations` and `migrate`.',
      'QuerySets are lazy; `select_related` avoids N+1.',
      'Admin, accounts, CSRF protection and escaping are built in.',
      'DRF adds serializers and APIs on top.',
    ],
  },
};
