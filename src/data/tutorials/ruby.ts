import type { Tutorial } from '../../types';

export const RUBY: Record<string, Tutorial> = {
  'ruby/ruby-basics': {
    goal: 'Read and write idiomatic Ruby: objects, symbols, blocks and collections.',
    steps: [
      {
        title: 'Everything is an object',
        body: `Even \`5\` and \`nil\` have methods. Try things out in \`irb\`, the interactive console.

Double-quoted strings interpolate with \`#{}\`. A method returns the value of its last expression, so \`return\` is rarely needed. A name that ends in \`?\` returns true or false by convention.

Only \`nil\` and \`false\` are falsy. \`0\` and \`""\` are truthy, unlike in JavaScript.`,
        code: {
          lang: 'ruby',
          src: `name = "Ada"
puts "Hi #{name}"

def double(n)
  n * 2            # returned automatically
end

[].empty?          # true
puts "yes" if 0    # prints yes`,
        },
      },
      {
        title: 'Symbols, arrays and hashes',
        body: `A symbol such as \`:status\` is a lightweight name, often used as a hash key. \`%w[a b c]\` is a quick way to write an array of strings.

\`user&.name\` returns nil instead of failing when \`user\` is nil.`,
        code: {
          lang: 'ruby',
          src: `hero = { name: "Ada", level: 3 }
hero[:name]              # "Ada"
hero[:gold]              # nil
hero.fetch(:gold, 0)     # 0

%w[a b c]                # ["a", "b", "c"]
user&.name`,
        },
      },
      {
        title: 'Blocks and collections',
        body: `A block is a piece of code you pass to a method, with \`{ }\` or \`do … end\`. Most loops in Ruby are written this way.

- \`each\`: do something with every element.
- \`map\`: turn every element into something else.
- \`select\`: keep the ones that match.
- \`reduce\`: combine all into one value.`,
        code: {
          lang: 'ruby',
          src: `[1, 2, 3].map { |n| n * 2 }                  # [2, 4, 6]
[1, 2, 3, 4].select { |n| n.even? }          # [2, 4]
[1, 2, 3].reduce(0) { |sum, n| sum + n }     # 6

%w[fire ice].each do |spell|
  puts spell
end`,
        },
        tryIt: 'From a list of hashes with `:name` and `:level`, get the names of everyone above level 5.',
      },
      {
        title: 'yield',
        body: 'Your own methods can take a block too. `yield` calls it.',
        code: {
          lang: 'ruby',
          src: `def timed
  start = Time.now
  result = yield
  puts "took #{Time.now - start}s"
  result
end

timed { sleep 0.1 }`,
        },
      },
      {
        title: 'Classes and modules',
        body: `\`initialize\` is the constructor, and \`@name\` is an instance variable. \`attr_accessor\` creates a getter and a setter, and \`attr_reader\` only a getter. \`<\` means "inherits from".

A module adds methods to a class. If your class defines \`each\`, then \`include Enumerable\` gives it \`map\`, \`select\`, \`sort_by\` and many more.`,
        code: {
          lang: 'ruby',
          src: `class Animal
  attr_accessor :name
  def initialize(name) = @name = name
end

class Dog < Animal
  def speak = "Woof, I am #{name}"
end

class Party
  include Enumerable
  def initialize(*heroes) = @heroes = heroes
  def each(&block) = @heroes.each(&block)
end
Party.new("Ada", "Bo").map(&:upcase)     # ["ADA", "BO"]`,
        },
      },
      {
        title: 'Gems and frozen objects',
        body: `Libraries are called gems. List them in the \`Gemfile\`, and \`bundle install\` installs them. \`Gemfile.lock\` records the exact versions.

\`freeze\` makes an object unchangeable. Trying to change it raises a \`FrozenError\`.`,
        code: {
          lang: 'ruby',
          caption: 'Gemfile',
          src: `source "https://rubygems.org"
gem "httparty"
gem "rspec", group: :test

# bundle install
# bundle exec ruby app.rb

# NAME = "abc".freeze
# NAME << "d"          # FrozenError`,
        },
      },
    ],
    mistakes: [
      'Expecting `0` or `""` to be falsy.',
      'Reading a symbol key with a string: `h["name"]` is not `h[:name]`.',
      'Using `each` when you want the new array that `map` returns.',
    ],
    recap: [
      'Everything is an object, and the last expression is the return value.',
      'Only `nil` and `false` are falsy.',
      'Blocks drive `each`, `map`, `select` and `reduce`; `yield` calls a block.',
      'The `Gemfile` lists gems, and Bundler installs them.',
    ],
  },
  'ruby/rails': {
    goal: `Build a database-backed site fast by following Rails' conventions.`,
    steps: [
      {
        title: 'Convention over configuration',
        body: `Rails decides names and places for you. A \`Post\` model uses the table \`posts\`, a \`PostsController\` uses the views in \`app/views/posts\`. If you follow the names, there is nothing to configure.

\`generate scaffold\` creates the model, migration, controller and views for a resource: good for a prototype, and for seeing how the parts fit.`,
        code: {
          lang: 'shell',
          src: `rails new blog
cd blog
bin/rails generate scaffold Post title:string body:text published:boolean
bin/rails db:migrate
bin/rails server
bin/rails console        # try your models interactively`,
        },
      },
      {
        title: 'Migrations and Active Record',
        body: `Active Record is Rails' ORM. Migrations change the schema, and the generator understands names such as \`AddAgeToUsers\`. After \`db:migrate\`, \`db/schema.rb\` describes the whole current structure. Commit it, so everyone has the same.

\`Post.find(999)\` raises \`ActiveRecord::RecordNotFound\` if there is no such row, and Rails turns that into a 404. \`find_by\` returns nil instead.`,
        code: {
          lang: 'ruby',
          src: `# bin/rails generate migration AddAgeToUsers age:integer

Post.create(title: "Hello")
Post.find(1)
Post.find_by(title: "Nope")              # nil
Post.where(published: true).order(created_at: :desc).limit(5)`,
        },
      },
      {
        title: 'Models: associations, validations, scopes',
        body: `\`belongs_to :user\` means that the \`posts\` table has a \`user_id\` column. For many-to-many, use \`has_many :through\` with a join model.

Validations stop bad records from being saved. A scope is a named, chainable query.`,
        code: {
          lang: 'ruby',
          caption: 'app/models/post.rb',
          src: `class Post < ApplicationRecord
  belongs_to :user
  has_many :comments, dependent: :destroy
  has_many :taggings
  has_many :tags, through: :taggings

  validates :title, presence: true, length: { maximum: 200 }
  scope :published, -> { where(published: true) }
end

# Post.published.limit(3)`,
        },
      },
      {
        title: 'Routes and controllers',
        body: `\`resources :posts\` creates the seven standard RESTful routes: index, show, new, create, edit, update, destroy. \`bin/rails routes\` lists them.

\`before_action\` runs a method before the actions. Strong parameters allow only the attributes you name, so nobody can set \`admin: true\` through a form. After a successful create, redirect to the new record.`,
        code: {
          lang: 'ruby',
          caption: 'app/controllers/posts_controller.rb',
          src: `class PostsController < ApplicationController
  before_action :set_post, only: %i[show edit update destroy]

  def create
    @post = Current.user.posts.new(post_params)
    if @post.save
      redirect_to @post, notice: "Saved"
    else
      render :new, status: :unprocessable_entity
    end
  end

  private

  def set_post = @post = Post.find(params[:id])
  def post_params = params.require(:post).permit(:title, :body)
end`,
        },
      },
      {
        title: 'Views and N+1',
        body: `In ERB, \`<%= %>\` prints the result (escaped), and \`<% %>\` only runs code.

If a list shows each post's comments, Rails runs one query per post. \`Post.includes(:comments)\` loads them all at once.`,
        code: {
          lang: 'erb',
          caption: 'app/views/posts/index.html.erb',
          src: `<%# controller: @posts = Post.published.includes(:comments) %>
<% @posts.each do |post| %>
  <h2><%= link_to post.title, post %></h2>
  <p><%= post.comments.size %> comments</p>
<% end %>`,
        },
        tryIt: 'Watch the log of `bin/rails server` while you load a list, with and without `includes`.',
      },
      {
        title: 'Login',
        body: 'Since Rails 8, `bin/rails generate authentication` writes a simple session-based login into your app: a user model, sessions and password reset. The code is yours to change. Devise is the well-known gem when you need more.',
        code: {
          lang: 'shell',
          src: `bin/rails generate authentication
bin/rails db:migrate`,
        },
      },
    ],
    mistakes: [
      'Passing `params[:post]` straight to the model without `permit`.',
      'Editing `schema.rb` by hand instead of writing a migration.',
      'Showing associations in a list without `includes`.',
    ],
    recap: [
      'Follow the naming conventions, and Rails connects the parts.',
      '`resources` gives seven RESTful routes.',
      '`belongs_to` needs a foreign key column; `has_many :through` is many-to-many.',
      'Use strong parameters, validations and `includes`.',
    ],
  },
  'ruby/hotwire': {
    goal: 'Make a Rails app feel instant with little JavaScript, and cover it with tests and background jobs.',
    steps: [
      {
        title: 'HTML over the wire',
        body: `Many apps send JSON and build the page in the browser. Hotwire sends finished HTML from the server instead. It has two parts: Turbo, which updates the page, and Stimulus, for small bits of JavaScript.

Turbo Drive works without any code. It intercepts links and forms, fetches the next page in the background and swaps the body, with no full reload.

Because of that, a form with errors must answer with status 422. With a 200, Turbo does not show the result.`,
        code: {
          lang: 'ruby',
          src: `if @post.save
  redirect_to @post
else
  render :new, status: :unprocessable_entity     # 422
end`,
        },
      },
      {
        title: 'Turbo Frames and Streams',
        body: `A \`<turbo-frame>\` is an area that navigates on its own. A link inside it replaces only the frame with the same id.

Turbo Streams change several parts of a page with actions such as \`append\`, \`replace\` and \`remove\`. They can come as the answer to a form, or be broadcast to other users over Action Cable, which is Rails' WebSockets.`,
        code: {
          lang: 'erb',
          src: `<%= turbo_frame_tag "comments" do %>
  <%= render @post.comments %>
<% end %>

<%# create.turbo_stream.erb %>
<%= turbo_stream.append "comments", @comment %>
<%= turbo_stream.remove "empty-message" %>

<%# live for everyone: in the model  broadcasts_to :post %>
<%# and in the view                  <%= turbo_stream_from @post %> %>`,
        },
      },
      {
        title: 'Stimulus',
        body: `Stimulus connects JavaScript to HTML through attributes:

- \`data-controller="hello"\` attaches a controller.
- \`data-hello-target="name"\` marks an element, which the controller reads as \`this.nameTarget\`.
- \`data-action="click->hello#greet"\` calls a method on an event.

A new Rails app needs no Node or bundler: import maps let the browser load modules directly.`,
        code: {
          lang: 'js',
          caption: 'app/javascript/controllers/hello_controller.js',
          src: `import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  static targets = ["name"];
  greet() {
    alert(\`Hello, \${this.nameTarget.value}\`);
  }
}
// <div data-controller="hello">
//   <input data-hello-target="name">
//   <button data-action="click->hello#greet">Greet</button>
// </div>`,
        },
        tryIt: 'Build a "copy to clipboard" button with a Stimulus controller of about ten lines.',
      },
      {
        title: 'Background jobs',
        body: 'Active Job is the common interface for background work. `perform_later` puts the job on the queue, and `perform_now` runs it at once. In Rails 8, the default backend is Solid Queue, which stores jobs in your database, so you need no Redis.',
        code: {
          lang: 'ruby',
          src: `class WelcomeJob < ApplicationJob
  queue_as :default
  retry_on Net::OpenTimeout, attempts: 5

  def perform(user)
    UserMailer.welcome(user).deliver_now
  end
end

WelcomeJob.perform_later(user)`,
        },
      },
      {
        title: 'Testing with RSpec',
        body: `Rails comes with Minitest. Many teams use RSpec instead, where an expectation reads \`expect(total).to eq(10)\`. FactoryBot builds test data.

- Model specs test rules and methods.
- Request specs send an HTTP request through the whole stack.`,
        code: {
          lang: 'ruby',
          src: `FactoryBot.define do
  factory(:post) { title { "Hello" }; user }
end

RSpec.describe "Posts", type: :request do
  it "shows a post" do
    post = create(:post, title: "Hotwire")
    get post_path(post)
    expect(response).to have_http_status(:ok)
    expect(response.body).to include("Hotwire")
  end
end`,
        },
      },
      {
        title: 'System tests',
        body: 'System tests use Capybara to drive a real or headless browser through your app. They also cover Turbo and Stimulus, so keep a few for the most important journeys.',
        code: {
          lang: 'ruby',
          src: `it "adds a comment without reloading", type: :system do
  visit post_path(create(:post))
  fill_in "Comment", with: "Nice!"
  click_button "Send"
  expect(page).to have_content("Nice!")
end`,
        },
      },
    ],
    mistakes: [
      'Answering a failed form with status 200.',
      'Using different ids for the frame on the page and in the response.',
      'Reaching for a JavaScript framework before trying a frame or stream.',
    ],
    recap: [
      'Turbo swaps HTML from the server; Stimulus adds small behaviours.',
      'Frames replace one area; streams append, replace or remove several.',
      '`perform_later` queues a job, on Solid Queue by default.',
      'Minitest is built in, RSpec is popular, Capybara drives the browser.',
    ],
  },
};
