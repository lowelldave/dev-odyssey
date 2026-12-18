import type { Tutorial } from '../../types';

export const ANGULAR: Record<string, Tutorial> = {
  'angular/angular-basics': {
    goal: 'Build Angular components with signals, the new template syntax and dependency injection.',
    steps: [
      {
        title: 'Components',
        body: `Angular apps are written in TypeScript. A component is a class with the \`@Component\` decorator, which holds its selector, template and styles.

Components are standalone by default, so each lists what its template uses in \`imports\`. The CLI creates one with \`ng generate component\`.`,
        code: {
          lang: 'ts',
          caption: 'app/hello.ts',
          src: `// npm install -g @angular/cli && ng new quest && ng serve
// ng generate component product-list
import { Component } from '@angular/core';

@Component({
  selector: 'app-hello',
  template: \`<h1>Hello {{ name }}</h1>\`,
})
export class Hello {
  name = 'Ada';
}`,
        },
      },
      {
        title: 'Signals',
        body: `A signal holds a reactive value. Read it by calling it: \`count()\`. Change it with \`set\`, or with \`update\` when the new value depends on the old one.

- \`computed()\` returns a read-only signal that recalculates when the signals it reads change.
- \`effect()\` runs code when the signals it reads change, for things such as saving to storage.`,
        code: {
          lang: 'ts',
          src: `import { computed, effect, signal } from '@angular/core';

export class Counter {
  count = signal(0);
  double = computed(() => this.count() * 2);

  constructor() {
    effect(() => localStorage.setItem('count', String(this.count())));
  }
  add() { this.count.update((n) => n + 1); }
  reset() { this.count.set(0); }
}`,
        },
      },
      {
        title: 'Binding in templates',
        body: `- \`{{ title }}\` prints a value as text.
- \`[src]="url"\` sets a property from an expression.
- \`(click)="save()"\` listens to an event.

A pipe transforms a value for display, such as \`{{ price | currency }}\`. Import the pipe in the component.`,
        code: {
          lang: 'html',
          src: `<img [src]="hero().image" [alt]="hero().name" />
<p>{{ price() | currency: 'EUR' }}</p>
<p>{{ today | date: 'mediumDate' }}</p>
<button (click)="add()" [disabled]="count() >= 10">Add</button>`,
        },
      },
      {
        title: 'Control flow',
        body: `\`@if\`, \`@for\` and \`@switch\` are part of the template language. They replace the older \`*ngIf\` and \`*ngFor\`.

\`@for\` requires \`track\`, which tells Angular how to recognise each item, so it can reuse the DOM nodes. \`@empty\` is shown when the list has nothing.`,
        code: {
          lang: 'html',
          src: `@if (user(); as u) {
  <p>Hi {{ u.name }}</p>
} @else {
  <a routerLink="/login">Log in</a>
}

@for (item of items(); track item.id) {
  <li>{{ item.name }}</li>
} @empty {
  <li>Nothing here yet</li>
}`,
        },
        tryIt: 'Build a list with a button that adds items, using a signal, `@for` and `@empty`.',
      },
      {
        title: 'Inputs and outputs',
        body: 'A parent passes values down to `input()`, which is a signal in the child. The child reports back through `output()`.',
        code: {
          lang: 'ts',
          caption: 'quest-card.ts',
          src: `import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-quest-card',
  template: \`
    <h2>{{ title() }}</h2>
    <button (click)="completed.emit()">Complete</button>
  \`,
})
export class QuestCard {
  title = input.required<string>();
  level = input(1);                 // with a default value
  completed = output<void>();
}
// <app-quest-card [title]="q.title" (completed)="finish(q)" />`,
        },
      },
      {
        title: 'Services and change detection',
        body: `Services hold logic and data that several components share. \`@Injectable({ providedIn: 'root' })\` makes one instance for the whole app. Get it with \`inject()\`.

By default, Angular checks components broadly for changes. With \`ChangeDetectionStrategy.OnPush\`, it checks one only when its inputs, its events or the signals it uses change. With signals, that is easy to adopt and faster.`,
        code: {
          lang: 'ts',
          src: `@Injectable({ providedIn: 'root' })
export class CartService {
  private items = signal<Item[]>([]);
  readonly total = computed(() => this.items().reduce((sum, i) => sum + i.price, 0));
  add(item: Item) { this.items.update((list) => [...list, item]); }
}

@Component({
  selector: 'app-cart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`Total: {{ cart.total() }}\`,
})
export class Cart {
  protected cart = inject(CartService);
}`,
        },
      },
    ],
    mistakes: [
      'Forgetting the parentheses when you read a signal.',
      'Changing an array inside a signal with `push` instead of setting a new one.',
      'Using `effect()` to calculate a value that could be `computed()`.',
    ],
    recap: [
      'Signals: read by calling, change with `set` or `update`.',
      '`[property]` goes in, `(event)` comes out, `{{ }}` prints.',
      '`@for` needs `track`.',
      'Root services are singletons that you get with `inject()`.',
    ],
  },
  'angular/rxjs': {
    goal: `Handle streams, HTTP and forms with RxJS and Angular's own tools.`,
    steps: [
      {
        title: 'Observables',
        body: `An observable is a stream of values over time: clicks, keystrokes, an HTTP response. Most are cold, so nothing happens until you subscribe.

Operators inside \`pipe()\` transform the stream. \`map\` turns each value into a new one. \`tap\` runs a side effect, such as logging, and changes nothing.`,
        code: {
          lang: 'ts',
          src: `import { map, of, tap } from 'rxjs';

of(1, 2, 3)
  .pipe(
    map((n) => n * 10),
    tap((n) => console.log('saw', n)),
  )
  .subscribe((n) => console.log(n));     // 10, 20, 30`,
        },
      },
      {
        title: 'HttpClient',
        body: `Register it with \`provideHttpClient()\` in \`app.config.ts\`. Its methods return observables. \`catchError\` handles a failure and can return a fallback.

An interceptor sees every request, which makes it the place for adding a token.`,
        code: {
          lang: 'ts',
          caption: 'app.config.ts',
          src: `const auth: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { Authorization: \`Bearer \${inject(AuthService).token()}\` } }));

export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), provideHttpClient(withInterceptors([auth]))],
};

// in a service
private http = inject(HttpClient);
list() {
  return this.http.get<Quest[]>('/api/quests').pipe(catchError(() => of([])));
}`,
        },
      },
      {
        title: 'Choosing a flattening operator',
        body: `When a value starts another request, choose what happens if a new value arrives meanwhile:

- \`switchMap\` cancels the earlier request. Right for search.
- \`exhaustMap\` ignores new values until the request is finished. Right for a Save button.
- \`concatMap\` queues them, in order.
- \`mergeMap\` runs them all at once.

For search, add \`debounceTime(300)\`, which waits until typing has paused for 300 ms, and \`distinctUntilChanged()\`, which skips a value equal to the last one.`,
        code: {
          lang: 'ts',
          src: `results$ = this.search.valueChanges.pipe(
  debounceTime(300),
  distinctUntilChanged(),
  switchMap((q) => this.http.get<Item[]>(\`/api/items?q=\${q}\`)),
);`,
        },
        tryIt: 'Build this search, type quickly, and watch the cancelled requests in the Network tab.',
      },
      {
        title: 'Combining and remembering',
        body: `\`forkJoin([a$, b$])\` waits until all are complete and then emits once, with the last value of each, like \`Promise.all\`.

A \`Subject\` passes on values you send. A \`BehaviorSubject\` also holds a current value and gives it to every new subscriber at once.`,
        code: {
          lang: 'ts',
          src: `forkJoin([this.users.list(), this.quests.list()]).subscribe(([users, quests]) => {
  console.log(users.length, quests.length);
});

const theme$ = new BehaviorSubject('dark');
theme$.subscribe(console.log);     // "dark" immediately
theme$.next('light');`,
        },
      },
      {
        title: 'Unsubscribing',
        body: `A subscription you never end keeps running after the component is gone, and leaks memory. Best is not to subscribe by hand at all:

- The \`async\` pipe subscribes in the template and unsubscribes for you.
- \`toSignal(observable$)\` turns a stream into a signal.
- If you must subscribe, add \`takeUntilDestroyed()\`.`,
        code: {
          lang: 'ts',
          src: `quests = toSignal(this.service.list(), { initialValue: [] });
// template:  @for (q of quests(); track q.id) { ... }

constructor() {
  this.events.stream$.pipe(takeUntilDestroyed()).subscribe((e) => this.handle(e));
}
// or in the template:  {{ user$ | async }}`,
        },
      },
      {
        title: 'Forms and routes',
        body: `Reactive forms are defined in the class with \`FormGroup\` and \`FormControl\`, and validators such as \`Validators.required\`.

In the router, a guard is a function of type \`CanActivateFn\`: it returns true, or a redirect. \`loadComponent\` loads a page's code only when it is opened.`,
        code: {
          lang: 'ts',
          src: `form = new FormGroup({
  email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
});
save() { if (this.form.valid) this.service.save(this.form.getRawValue()).subscribe(); }

const loggedIn: CanActivateFn = () =>
  inject(AuthService).user() ? true : inject(Router).createUrlTree(['/login']);

export const routes: Routes = [
  { path: 'admin', canActivate: [loggedIn], loadComponent: () => import('./admin').then((m) => m.Admin) },
];`,
        },
      },
    ],
    mistakes: [
      'Using `mergeMap` for search, so old answers overwrite new ones.',
      'Subscribing by hand and never unsubscribing.',
      'Calling an HTTP method without subscribing, and wondering why nothing is sent.',
    ],
    recap: [
      'Observables start when you subscribe; operators shape the stream.',
      '`switchMap` cancels, `exhaustMap` ignores, `concatMap` queues.',
      'Prefer the `async` pipe or `toSignal` over manual subscriptions.',
      'Interceptors add tokens, guards protect routes.',
    ],
  },
  'angular/nest': {
    goal: 'Build a structured Node backend with NestJS.',
    steps: [
      {
        title: 'Modules, controllers, providers',
        body: `Nest borrows Angular's ideas: modules and dependency injection. Under the hood it uses Express by default.

- A controller handles routes.
- A provider, usually a service, holds the business logic. \`@Injectable()\` marks it.
- A module groups them. \`imports\` lists other modules it needs, and \`exports\` what it shares.

Nest passes a service to a controller through the constructor.`,
        code: {
          lang: 'ts',
          src: `@Injectable()
export class CatsService {
  private cats: Cat[] = [];
  findAll() { return this.cats; }
}

@Controller('cats')
export class CatsController {
  constructor(private readonly cats: CatsService) {}
  @Get() findAll() { return this.cats.findAll(); }        // GET /cats
}

@Module({ controllers: [CatsController], providers: [CatsService], exports: [CatsService] })
export class CatsModule {}`,
        },
      },
      {
        title: 'The CLI and routes',
        body: `\`nest g resource users\` creates a whole CRUD module with a controller, service and DTOs.

Read the request with decorators: \`@Param('id')\`, \`@Query('page')\`, \`@Body()\`. Throw one of Nest's exceptions for errors: \`NotFoundException\` becomes a 404.`,
        code: {
          lang: 'ts',
          src: `// npx @nestjs/cli new quest && cd quest && npx nest g resource users

@Get(':id')
findOne(@Param('id', ParseIntPipe) id: number) {
  const user = this.users.findOne(id);
  if (!user) throw new NotFoundException(\`No user \${id}\`);
  return user;
}

@Post()
create(@Body() dto: CreateUserDto) { return this.users.create(dto); }`,
        },
      },
      {
        title: 'Validation with DTOs',
        body: `A DTO (data transfer object) describes the body. It is a class, not an interface, because interfaces disappear when TypeScript compiles, and the decorators need something at runtime.

\`class-validator\` provides the rules and \`ValidationPipe\` applies them. With \`whitelist: true\`, properties that are not in the DTO are removed, so nobody can sneak in \`isAdmin\`.`,
        code: {
          lang: 'ts',
          src: `import { IsEmail, IsString, MinLength } from 'class-validator';

export class CreateUserDto {
  @IsEmail() email: string;
  @IsString() @MinLength(12) password: string;
}

// main.ts
const app = await NestFactory.create(AppModule);
app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
await app.listen(process.env.PORT ?? 3000);`,
        },
        tryIt: 'Send an extra field and a bad email, and compare what your service receives with and without `ValidationPipe`.',
      },
      {
        title: 'Guards and pipes',
        body: `A guard decides whether a request may continue: that is where authorization goes. A pipe transforms or validates input, such as turning \`"5"\` into \`5\`.

For tokens, use \`@nestjs/jwt\`. Put a guard on a route or a whole controller with \`@UseGuards\`.`,
        code: {
          lang: 'ts',
          src: `@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private jwt: JwtService) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const token = req.headers.authorization?.replace('Bearer ', '');
    try {
      req.user = await this.jwt.verifyAsync(token);
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}

@UseGuards(AuthGuard)
@Get('me')
me(@Req() req) { return req.user; }`,
        },
      },
      {
        title: 'Interceptors',
        body: 'An interceptor wraps the handler: it runs before and after. Use it to transform responses, log, cache or measure time.',
        code: {
          lang: 'ts',
          src: `@Injectable()
export class TimingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const start = Date.now();
    return next.handle().pipe(
      tap(() => console.log(\`\${context.getHandler().name} took \${Date.now() - start} ms\`)),
    );
  }
}
// request -> middleware -> guards -> interceptors -> pipes -> handler -> interceptors`,
        },
      },
      {
        title: 'Configuration, database and docs',
        body: `- \`@nestjs/config\` loads environment variables.
- Nest works with Prisma and TypeORM, and also with GraphQL and microservices.
- \`@nestjs/swagger\` generates OpenAPI documentation from your controllers and DTOs.`,
        code: {
          lang: 'ts',
          src: `@Module({ imports: [ConfigModule.forRoot({ isGlobal: true }), UsersModule] })
export class AppModule {}

const config = new DocumentBuilder().setTitle('Quest API').setVersion('1.0').addBearerAuth().build();
SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));`,
        },
      },
    ],
    mistakes: [
      'Describing a body with an interface, so it is never validated.',
      'Forgetting to export a service that another module needs.',
      'Putting authorization in a pipe or in the handler instead of a guard.',
    ],
    recap: [
      'Modules group controllers and providers, joined by constructor injection.',
      'DTO classes plus `ValidationPipe` check the input.',
      'Guards decide, pipes transform, interceptors wrap.',
      'The CLI, config and Swagger packages do the routine work.',
    ],
  },
};
