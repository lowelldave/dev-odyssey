import type { Tutorial } from '../../types';

export const JAVA: Record<string, Tutorial> = {
  'java/java-basics': {
    goal: 'Write modern Java: records, collections, streams and switch expressions.',
    steps: [
      {
        title: 'Classes and records',
        body: `A class holds data and methods. A \`static\` member belongs to the class itself, so you call it without an instance.

A record is a short way to write an immutable data carrier. You get a constructor, \`equals\`, \`toString\` and accessors named after the parts: \`p.x()\`, not \`p.getX()\`.

\`var\` lets the compiler infer the type of a local variable. The type is still fixed.`,
        code: {
          lang: 'java',
          src: `record Point(int x, int y) {
    static Point origin() { return new Point(0, 0); }
}

var p = new Point(3, 4);
System.out.println(p.x());                       // 3
System.out.println(p.equals(new Point(3, 4)));   // true`,
        },
      },
      {
        title: 'Comparing and collections',
        body: `\`==\` on objects asks whether they are the same object. To compare the contents of Strings, use \`equals()\`.

- \`List\`: ordered. \`Set\`: no duplicates. \`Map\`: keys and values.
- \`List.of(...)\` creates an unmodifiable list. Calling \`add\` on it throws \`UnsupportedOperationException\`.
- Generics need object types: \`List<Integer>\`, not \`List<int>\`.`,
        code: {
          lang: 'java',
          src: `"abc".equals(other);                 // contents

List<Integer> numbers = new ArrayList<>(List.of(1, 2, 3));
numbers.add(4);

Map<String, List<String>> byCity = new HashMap<>();
byCity.computeIfAbsent("Paris", k -> new ArrayList<>()).add("Ada");   // creates the list if missing`,
        },
      },
      {
        title: 'Streams',
        body: 'A stream passes the elements of a collection through steps: `filter` keeps some, `map` changes each, and a last step collects the result. `Collectors.groupingBy` sorts elements into groups by a key.',
        code: {
          lang: 'java',
          src: `List<String> names = users.stream()
    .filter(User::active)
    .map(User::name)
    .toList();

long even = Stream.of(1, 2, 3, 4).filter(n -> n % 2 == 0).count();   // 2

Map<String, List<User>> byCity = users.stream()
    .collect(Collectors.groupingBy(User::city));`,
        },
        tryIt: 'From a list of words, build a map from word length to the words with that length.',
      },
      {
        title: 'Optional instead of null',
        body: 'Calling a method on `null` throws a `NullPointerException`. `Optional<T>` says openly that a value may be missing, and makes the caller decide what to do.',
        code: {
          lang: 'java',
          src: `String name = Optional.ofNullable(input).orElse("anon");

Optional<User> user = findUser("ada@example.com");
user.ifPresent(u -> System.out.println(u.name()));
User u = user.orElseThrow(() -> new NotFoundException("No such user"));`,
        },
      },
      {
        title: 'Switch, sealed types and exceptions',
        body: `A switch expression gives back a value, and cases with \`->\` do not fall through into the next.

\`sealed\` limits which classes may implement or extend a type. The compiler then knows every case, so a switch needs no default.

Checked exceptions such as \`IOException\` must be caught or declared with \`throws\`. Unchecked ones, the subclasses of \`RuntimeException\`, need not. Try-with-resources closes files and connections automatically.`,
        code: {
          lang: 'java',
          src: `String label = switch (day) { case MON -> "start"; case FRI -> "end"; default -> "middle"; };

sealed interface Shape permits Circle, Square {}
record Circle(double r) implements Shape {}
record Square(double side) implements Shape {}
double area(Shape s) {
    return switch (s) { case Circle c -> Math.PI * c.r() * c.r(); case Square q -> q.side() * q.side(); };
}

String read(Path path) throws IOException {
    try (var reader = Files.newBufferedReader(path)) { return reader.readLine(); }
}`,
        },
      },
      {
        title: 'Building, testing and threads',
        body: `Maven (\`pom.xml\`) and Gradle build the project and manage its dependencies.

Virtual threads, final in Java 21, are cheap threads for tasks that mostly wait, such as network calls. You can have hundreds of thousands of them with simple blocking code.`,
        code: {
          lang: 'shell',
          src: `mvn test          # compile and run the unit tests
mvn package       # build the jar
./gradlew test    # the same with Gradle

# in code:
#   try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
#       urls.forEach(url -> pool.submit(() -> fetch(url)));
#   }`,
        },
      },
    ],
    mistakes: [
      'Comparing Strings with `==`.',
      'Adding to a list made with `List.of`.',
      'Calling `optional.get()` without checking.',
    ],
    recap: [
      'Records are concise, immutable data carriers.',
      'Streams filter, map and collect.',
      '`Optional` makes missing values visible.',
      'Switch expressions and sealed types let the compiler check every case.',
    ],
  },
  'java/spring': {
    goal: 'Create a REST API with Spring Boot, and understand how it wires your classes together.',
    steps: [
      {
        title: 'Start a project',
        body: `Spring Initializr (start.spring.io) creates a project with the starters you choose. A starter is a bundle of dependencies that work together, and Spring Boot configures them automatically. \`spring-boot-starter-web\` brings an embedded Tomcat server.

\`@SpringBootApplication\` combines \`@Configuration\`, \`@EnableAutoConfiguration\` and \`@ComponentScan\`. Spring Boot 3 and later need at least Java 17.`,
        code: {
          lang: 'java',
          caption: 'QuestApplication.java',
          src: `@SpringBootApplication
public class QuestApplication {
    public static void main(String[] args) {
        SpringApplication.run(QuestApplication.class, args);
    }
}
// ./mvnw spring-boot:run            during development
// ./mvnw package && java -jar target/quest-0.0.1.jar`,
        },
      },
      {
        title: 'Dependency injection',
        body: `Spring creates your objects, called beans, and passes them where they are needed. Mark a class with \`@Component\`, or with a more specific form: \`@Service\` for business logic, \`@Repository\` for data access.

Use constructor injection. The dependency is visible, can be \`final\`, and is easy to replace in a test. A single constructor needs no \`@Autowired\`.

By default, a bean is a singleton: one instance for the whole app. So do not keep data of one request in its fields.`,
        code: {
          lang: 'java',
          src: `@Service
public class UserService {
    private final UserRepository users;

    public UserService(UserRepository users) {
        this.users = users;
    }
    public Optional<User> find(long id) { return users.findById(id); }
}`,
        },
      },
      {
        title: 'Controllers',
        body: `\`@RestController\` returns JSON. Map methods with \`@GetMapping\`, \`@PostMapping\` and so on.

- \`@PathVariable\` reads \`{id}\` from the path.
- \`@RequestParam\` reads \`?page=2\`.
- \`@RequestBody\` turns the JSON body into an object.

Choose the status with \`ResponseEntity\` or \`@ResponseStatus\`.`,
        code: {
          lang: 'java',
          src: `@RestController
@RequestMapping("/users")
public class UserController {
    private final UserService service;
    public UserController(UserService service) { this.service = service; }

    @GetMapping
    List<User> list(@RequestParam(defaultValue = "0") int page) { return service.list(page); }

    @GetMapping("/{id}")
    ResponseEntity<User> get(@PathVariable long id) { return ResponseEntity.of(service.find(id)); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    User create(@Valid @RequestBody NewUser body) { return service.create(body); }
}`,
        },
      },
      {
        title: 'Validation and errors',
        body: `Put rules such as \`@NotBlank\` on the fields of the request object, and \`@Valid\` on the parameter. Bad input then gets a 400 before your code runs.

A class with \`@RestControllerAdvice\` and \`@ExceptionHandler\` methods handles exceptions from all controllers in one place.`,
        code: {
          lang: 'java',
          src: `public record NewUser(@NotBlank String name, @Email String email) {}

@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(NotFoundException.class)
    @ResponseStatus(HttpStatus.NOT_FOUND)
    Map<String, String> notFound(NotFoundException e) {
        return Map.of("code", "NOT_FOUND", "message", e.getMessage());
    }
}`,
        },
        tryIt: 'Send a user without a name to your endpoint and look at the 400 answer.',
      },
      {
        title: 'Configuration and profiles',
        body: `Settings live in \`application.yml\`. A profile changes them per environment: \`application-prod.yml\` is read on top when \`spring.profiles.active=prod\` is set.

\`@ConfigurationProperties\` maps a group of settings onto a typed class.`,
        code: {
          lang: 'yaml',
          caption: 'application.yml',
          src: `spring:
  datasource:
    url: \${DATABASE_URL}
quest:
  max-players: 4
  welcome: Hello, traveller

# java: @ConfigurationProperties(prefix = "quest")
#       public record QuestProperties(int maxPlayers, String welcome) {}
# run:  java -jar app.jar --spring.profiles.active=prod`,
        },
      },
      {
        title: 'Watching the app',
        body: 'Spring Boot Actuator adds endpoints for operations. `/actuator/health` tells a load balancer or Kubernetes whether the app is up. Expose only what you need: some endpoints show internals.',
        code: {
          lang: 'yaml',
          src: `management:
  endpoints:
    web:
      exposure:
        include: health,info`,
        },
      },
    ],
    mistakes: [
      'Injecting into fields with `@Autowired` instead of the constructor.',
      'Keeping request data in the fields of a singleton.',
      'Exposing every actuator endpoint to the internet.',
    ],
    recap: [
      'Starters and auto-configuration set up most things for you.',
      'Spring injects beans through constructors, as singletons by default.',
      '`@PathVariable`, `@RequestParam` and `@RequestBody` read the request.',
      'Validate with `@Valid`, and handle errors in one `@RestControllerAdvice`.',
    ],
  },
  'java/jpa': {
    goal: 'Store data with JPA, protect the API, and test each layer.',
    steps: [
      {
        title: 'Entities',
        body: `JPA maps classes to tables. \`@Entity\` marks the class and \`@Id\` the primary key. \`GenerationType.IDENTITY\` means that the database creates the id on insert.

For a relationship, one side owns the foreign key. Here that is \`Post.author\`. On the other side, \`mappedBy = "author"\` names that owning field.`,
        code: {
          lang: 'java',
          src: `@Entity
@Table(name = "users")
public class User {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String email;

    @OneToMany(mappedBy = "author")
    private List<Post> posts = new ArrayList<>();
}

@Entity
public class Post {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY)
    private User author;
}`,
        },
      },
      {
        title: 'Repositories and queries',
        body: `Extend \`JpaRepository\`, and you have saving, finding, deleting and paging without writing code. Spring Data also derives queries from method names: \`findByEmail\` just works.

For more, write JPQL with \`@Query\`. It looks like SQL, but uses entities and their fields instead of tables and columns.`,
        code: {
          lang: 'java',
          src: `public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);

    @Query("select u from User u where u.age > :age")
    List<User> olderThan(int age);

    @EntityGraph(attributePaths = "posts")       // loads the posts in the same query
    List<User> findAllByActiveTrue();
}`,
        },
      },
      {
        title: 'N+1 and transactions',
        body: `Relations that load lazily run a query when you touch them. Calling \`post.getComments()\` for 100 posts means 100 extra queries: the N+1 problem. Fetch them together with \`join fetch\` or an \`@EntityGraph\`.

\`@Transactional\` wraps a method in a transaction. By default, a \`RuntimeException\` rolls it back, but a checked exception does not.`,
        code: {
          lang: 'java',
          src: `@Transactional
public void transfer(long from, long to, BigDecimal amount) {
    Account a = accounts.findById(from).orElseThrow();
    Account b = accounts.findById(to).orElseThrow();
    a.withdraw(amount);      // throws if there is not enough money: nothing is saved
    b.deposit(amount);
}`,
        },
        tryIt: 'Switch on `spring.jpa.show-sql=true`, open a list page, and count the SELECT statements.',
      },
      {
        title: 'Migrations with Flyway',
        body: 'Do not let Hibernate change the production schema on its own. Flyway runs versioned SQL files in order and remembers which ones ran. By convention, the first is `V1__create_users.sql`: a version, two underscores, a description. Liquibase is an alternative.',
        code: {
          lang: 'sql',
          caption: 'src/main/resources/db/migration/V1__create_users.sql',
          src: `CREATE TABLE users (
  id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE
);
-- application.yml: spring.jpa.hibernate.ddl-auto: validate`,
        },
      },
      {
        title: 'Security',
        body: `Configure Spring Security by declaring a \`SecurityFilterChain\` bean. Passwords are hashed by a \`PasswordEncoder\` such as BCrypt.

With JWT, the signed token carries the claims (who, which role), so the server keeps no session. That makes the login stateless.`,
        code: {
          lang: 'java',
          src: `@Bean
SecurityFilterChain api(HttpSecurity http) throws Exception {
    return http
        .authorizeHttpRequests(a -> a
            .requestMatchers("/login", "/actuator/health").permitAll()
            .anyRequest().authenticated())
        .oauth2ResourceServer(o -> o.jwt(Customizer.withDefaults()))
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .build();
}

@Bean
PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }`,
        },
      },
      {
        title: 'Testing in layers',
        body: `- A unit test with JUnit 5 and Mockito: fake the repository with \`when(...).thenReturn(...)\`. \`@BeforeEach\` runs before every test.
- \`@WebMvcTest\` starts only the web layer, for controllers.
- \`@DataJpaTest\` starts only the JPA parts, with an embedded database by default.
- Testcontainers starts a real PostgreSQL in a throwaway Docker container.`,
        code: {
          lang: 'java',
          src: `@ExtendWith(MockitoExtension.class)
class UserServiceTest {
    @Mock UserRepository repo;
    @InjectMocks UserService service;

    @Test
    void findsAUser() {
        var user = new User("ada@example.com");
        when(repo.findById(1L)).thenReturn(Optional.of(user));
        assertEquals(user, service.find(1L).orElseThrow());
    }
}`,
        },
      },
    ],
    mistakes: [
      'Letting `ddl-auto: update` change a production database.',
      'Touching lazy relations in a loop.',
      'Storing passwords without a `PasswordEncoder`.',
    ],
    recap: [
      'Entities map to tables; `JpaRepository` gives you CRUD and derived queries.',
      '`@Transactional` rolls back on a `RuntimeException`.',
      'Flyway files are named `V1__description.sql` and run once, in order.',
      'Test controllers, data access and services in separate slices.',
    ],
  },
};
