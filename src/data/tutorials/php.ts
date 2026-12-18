import type { Tutorial } from '../../types';

export const PHP: Record<string, Tutorial> = {
  'php/php-basics': {
    goal: 'Write PHP 8 the modern way: typed, strict, and with Composer.',
    steps: [
      {
        title: 'Types and strict mode',
        body: `PHP can check the types of parameters, return values and properties. \`declare(strict_types=1);\` at the top of a file makes scalar checks strict for the calls in that file: a \`"5"\` is no longer accepted where an \`int\` is expected.

\`==\` converts types before comparing, with surprising results. \`===\` needs the same value and the same type. Use \`===\`.`,
        code: {
          lang: 'php',
          src: `<?php
declare(strict_types=1);

function add(int $a, int $b): int {
    return $a + $b;
}

add(2, 3);      // 5
add("2", 3);    // TypeError

var_dump("1" == 1);    // true
var_dump("1" === 1);   // false`,
        },
      },
      {
        title: 'Classes in PHP 8',
        body: `Constructor property promotion declares and fills properties in one place. A \`readonly\` property can be set only once. Named arguments let you pass values by parameter name, in any order.

Enums are a fixed set of values. A backed enum has a scalar behind each case, read with \`->value\`.`,
        code: {
          lang: 'php',
          src: `enum Status: string {
    case Active = 'active';
    case Banned = 'banned';
}

class User {
    public function __construct(
        public readonly string $name,
        private Status $status = Status::Active,
    ) {}
}

$user = new User(status: Status::Banned, name: 'Ada');   // named arguments
echo Status::Active->value;                              // "active"`,
        },
      },
      {
        title: 'match and null',
        body: `\`match\` is a stricter \`switch\`: it compares with \`===\`, returns a value and does not fall through. If nothing matches and there is no \`default\`, it throws an \`UnhandledMatchError\`.

- \`$input ?? 'guest'\` uses the right side if the left is not set or null.
- \`$user?->profile?->name\` becomes null as soon as one part is null.`,
        code: {
          lang: 'php',
          src: `$label = match ($code) {
    200, 201 => 'ok',
    404 => 'not found',
    default => 'other',
};

$name = $_GET['name'] ?? 'guest';
$city = $user?->address?->city;`,
        },
      },
      {
        title: 'Composer and autoloading',
        body: `Composer manages packages. \`composer require vendor/package\` adds one. \`composer.json\` lists what you need, and \`composer.lock\` records the exact versions installed, so everyone gets the same. Commit both.

PSR-4 is the rule that connects namespaces to folders: \`App\\Models\\User\` is in \`src/Models/User.php\`. One \`require\` line makes all classes available.

The PSR standards keep PHP code compatible between frameworks. PSR-7, for example, defines interfaces for HTTP requests and responses.`,
        code: {
          lang: 'json',
          caption: 'composer.json',
          src: `{
  "require": { "monolog/monolog": "^3.0" },
  "autoload": { "psr-4": { "App\\\\": "src/" } }
}`,
        },
        tryIt: `Create a project with one class in \`src/\`, run \`composer dump-autoload\`, and use the class after \`require 'vendor/autoload.php';\`.`,
      },
      {
        title: 'Databases with PDO',
        body: 'PDO talks to many databases. Use prepared statements: placeholders such as `:id` mark where values go, and the values are sent separately. Input can then never become SQL.',
        code: {
          lang: 'php',
          src: `$pdo = new PDO('mysql:host=localhost;dbname=quest', $user, $password, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

$stmt = $pdo->prepare('SELECT * FROM users WHERE id = :id');
$stmt->execute(['id' => $_GET['id']]);
$row = $stmt->fetch(PDO::FETCH_ASSOC);`,
        },
      },
      {
        title: 'Safe output and passwords',
        body: `Escape user text when you print it in HTML, with \`htmlspecialchars()\`. Otherwise a comment can contain a script.

Never invent your own password storage. \`password_hash()\` creates a slow, salted hash, and \`password_verify()\` checks it.`,
        code: {
          lang: 'php',
          src: `echo '<p>' . htmlspecialchars($comment) . '</p>';

$hash = password_hash($password, PASSWORD_DEFAULT);       // store this
if (password_verify($input, $hash)) {
    session_regenerate_id(true);
    $_SESSION['user_id'] = $user->id;
}`,
        },
      },
    ],
    mistakes: [
      'Comparing with `==`.',
      'Printing `$_GET` values without escaping.',
      'Building SQL by joining strings.',
    ],
    recap: [
      'Turn on strict types and compare with `===`.',
      'Promotion, `readonly`, enums and `match` make code shorter and safer.',
      'Composer installs packages; PSR-4 maps namespaces to folders.',
      'PDO placeholders, `htmlspecialchars()` and `password_hash()` are the security basics.',
    ],
  },
  'php/laravel': {
    goal: 'Build a site with Laravel: routes, controllers, Eloquent and Blade.',
    steps: [
      {
        title: 'Artisan',
        body: `\`artisan\` is Laravel's command-line tool. It generates code, runs migrations and more. \`-mc\` after \`make:model\` creates the migration and the controller along with the model.`,
        code: {
          lang: 'shell',
          src: `composer create-project laravel/laravel quest
cd quest
php artisan serve
php artisan make:model Post -mc     # model, migration, controller
php artisan migrate                 # run pending migrations
php artisan route:list              # every route
php artisan tinker                  # a shell inside your app`,
        },
      },
      {
        title: 'Routes and controllers',
        body: `Routes connect a URL to a controller method. If the route has \`{post}\` and the method asks for \`Post $post\`, Laravel loads the post for you, or answers 404. That is route model binding.

\`Route::resource\` creates all seven routes for a resource. \`apiResource\` leaves out \`create\` and \`edit\`, which only show forms.

Other things you type-hint in a controller are filled in by the service container. The \`auth\` middleware lets only signed-in users through.`,
        code: {
          lang: 'php',
          caption: 'routes/web.php',
          src: `Route::get('/posts/{post}', [PostController::class, 'show']);
Route::resource('posts', PostController::class)->middleware('auth');

// app/Http/Controllers/PostController.php
public function show(Post $post)
{
    return view('posts.show', ['post' => $post]);
}
public function store(Request $request, Newsletter $newsletter) { /* both are injected */ }`,
        },
      },
      {
        title: 'Migrations and models',
        body: `A migration describes a change to the schema in PHP. A model is the Eloquent class for a table: \`Post\` uses the table \`posts\`.

\`$fillable\` lists the attributes that may be set in bulk with \`create()\`. Without it, someone could send \`is_admin=1\` along with a form.

\`SoftDeletes\` sets \`deleted_at\` instead of removing the row.`,
        code: {
          lang: 'php',
          src: `Schema::create('posts', function (Blueprint $table) {
    $table->id();
    $table->foreignId('user_id')->constrained()->cascadeOnDelete();
    $table->string('title');
    $table->boolean('published')->default(false);
    $table->timestamps();
    $table->softDeletes();
});

class Post extends Model
{
    use SoftDeletes;
    protected $fillable = ['title', 'body'];
}`,
        },
      },
      {
        title: 'Relationships and N+1',
        body: 'Relationships are methods: `hasMany` on one side, `belongsTo` on the other. Reading `$post->comments` in a loop runs one query per post. Load them in advance with `with()`.',
        code: {
          lang: 'php',
          src: `// in Post
public function comments() { return $this->hasMany(Comment::class); }
public function user()     { return $this->belongsTo(User::class); }

$posts = Post::with('comments')->where('published', true)->latest()->get();

foreach ($posts as $post) {
    echo $post->comments->count();     // no extra queries
}`,
        },
        tryIt: 'Install Laravel Debugbar, open a list page, and compare the number of queries with and without `with()`.',
      },
      {
        title: 'Blade and Inertia',
        body: `Blade is the template engine. \`{{ $x }}\` escapes HTML, while \`{!! $x !!}\` prints it raw, so use that only for content you trust. A form that posts needs \`@csrf\`, a token that proves the form is yours.

Inertia.js lets you write the pages in Vue or React while keeping Laravel's routes and controllers, with no separate API.`,
        code: {
          lang: 'html',
          caption: 'resources/views/posts/create.blade.php',
          src: `<form method="POST" action="/posts">
  @csrf
  <input name="title" value="{{ old('title') }}">
  @error('title') <p>{{ $message }}</p> @enderror
  <button>Save</button>
</form>

@foreach ($posts as $post)
  <h2>{{ $post->title }}</h2>
@endforeach`,
        },
      },
      {
        title: 'Configuration and test data',
        body: `Call \`env()\` only inside the files in \`config/\`. In production, the configuration is cached and \`env()\` returns null elsewhere. Read settings with \`config()\`.

Factories create fake data for development and tests, and seeders fill the database.`,
        code: {
          lang: 'php',
          src: `// config/services.php
'stripe' => ['key' => env('STRIPE_KEY')],

// anywhere else
$key = config('services.stripe.key');

User::factory()->count(10)->create();      // ten fake users
// php artisan migrate:fresh --seed`,
        },
      },
    ],
    mistakes: [
      'Calling `env()` outside the config files.',
      'Printing user content with `{!! !!}`.',
      'Looping over a relationship without `with()`.',
    ],
    recap: [
      'Artisan generates code and runs migrations.',
      'Eloquent models have relationships; load them with `with()`.',
      'Route model binding finds the record for you.',
      'Blade escapes by default, and forms need `@csrf`.',
    ],
  },
  'php/laravel-pro': {
    goal: 'Add login, permissions, background work and tests to a Laravel app.',
    steps: [
      {
        title: 'Authentication',
        body: `Starter kits save you days. Laravel Breeze gives you minimal login, registration and password reset, and Jetstream adds teams and two-factor login.

Sanctum covers APIs in two ways. For your own single-page app, it uses cookie-based sessions with CSRF protection. For mobile apps and other clients, it creates tokens.`,
        code: {
          lang: 'php',
          src: `$token = $user->createToken('phone')->plainTextToken;   // shown only once

Route::middleware('auth:sanctum')->get('/me', fn (Request $r) => $r->user());

// the client sends:  Authorization: Bearer <token>`,
        },
      },
      {
        title: 'Validation with Form Requests',
        body: `A Form Request moves the rules out of the controller. It has two methods: \`authorize()\` and \`rules()\`. Type-hint it, and the controller only runs with valid data.

If validation fails on a normal web request, the user goes back to the form with the errors and the old input. An API client gets a 422 with JSON.`,
        code: {
          lang: 'php',
          src: `// php artisan make:request StorePostRequest
class StorePostRequest extends FormRequest
{
    public function authorize(): bool { return $this->user() !== null; }

    public function rules(): array
    {
        return ['title' => ['required', 'max:200'], 'body' => ['required']];
    }
}

public function store(StorePostRequest $request)
{
    $post = $request->user()->posts()->create($request->validated());
    return redirect()->route('posts.show', $post);
}`,
        },
      },
      {
        title: 'Policies and rate limits',
        body: `A policy holds the authorization rules for one model: who may update this post? Ask it in the controller with \`Gate::authorize\`, and in Blade with \`@can\`.

The \`throttle:60,1\` middleware allows 60 requests per minute.`,
        code: {
          lang: 'php',
          src: `class PostPolicy
{
    public function update(User $user, Post $post): bool
    {
        return $user->id === $post->user_id;
    }
}

Gate::authorize('update', $post);       // 403 if not allowed
// Blade:  @can('update', $post) <a href="...">Edit</a> @endcan

Route::middleware('throttle:60,1')->group(function () { /* ... */ });`,
        },
      },
      {
        title: 'Queues',
        body: 'Slow work belongs in a job. A job class that implements `ShouldQueue` runs on the queue, not during the request. Send it with `dispatch()`, and run a worker to process it.',
        code: {
          lang: 'php',
          src: `class SendWelcome implements ShouldQueue
{
    use Queueable;
    public int $tries = 3;

    public function __construct(public User $user) {}
    public function handle(): void { Mail::to($this->user)->send(new WelcomeMail()); }
}

SendWelcome::dispatch($user);

// php artisan queue:work          process jobs
// php artisan queue:retry all     try the failed ones again`,
        },
      },
      {
        title: 'Scheduled tasks',
        body: 'Describe your schedule in code. The server needs one cron entry, which calls `schedule:run` every minute. Laravel decides what is due.',
        code: {
          lang: 'php',
          caption: 'routes/console.php',
          src: `use Illuminate\\Support\\Facades\\Schedule;

Schedule::command('reports:send')->dailyAt('08:00');
Schedule::job(new PruneOldCarts)->hourly();

// crontab:
// * * * * * cd /var/www/quest && php artisan schedule:run >> /dev/null 2>&1`,
        },
      },
      {
        title: 'Tests with Pest',
        body: `Laravel supports Pest and PHPUnit. Pest reads like a sentence. \`RefreshDatabase\` gives each test a clean, migrated database. \`actingAs\` signs a user in, and \`assertCreated()\` checks for status 201.

Fakes replace side effects. After \`Queue::fake()\`, jobs are recorded but not run, so you can check that they were sent.`,
        code: {
          lang: 'php',
          src: `uses(RefreshDatabase::class);

it('creates a post', function () {
    Queue::fake();
    $user = User::factory()->create();

    $this->actingAs($user)
        ->postJson('/api/posts', ['title' => 'Hello', 'body' => 'World'])
        ->assertCreated();

    expect($user->posts)->toHaveCount(1);
    Queue::assertPushed(NotifyFollowers::class);
});`,
        },
        tryIt: `Write a test that a user cannot update someone else's post: expect a 403.`,
      },
    ],
    mistakes: [
      'Checking permissions only in Blade.',
      'Sending email inside the request instead of in a job.',
      'Forgetting to restart the queue workers after a deploy.',
    ],
    recap: [
      'Breeze scaffolds login; Sanctum handles SPA sessions and API tokens.',
      'Form Requests validate, policies authorize.',
      'Jobs implement `ShouldQueue`; `queue:work` processes them.',
      'Test with `RefreshDatabase`, `actingAs` and fakes.',
    ],
  },
};
