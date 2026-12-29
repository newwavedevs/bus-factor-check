# Bus Factor Check

What happens to your code if your best engineer leaves? Choose the roles on your team for a quick estimate, or run one git command and see how much of the codebase only one person knows. The result is the bus factor, also called the truck factor.

Everything runs in the browser. The file with your history is not uploaded, and there are no dependencies.

## Quick check, no file

Open `index.html` and choose the roles on the team, how many people there are and what each of them is responsible for. The list of parts has a search. You get a score out of 10 and a line for each person that says which parts would have nobody left if they leave.

The score is the share of parts that at least two people are responsible for, and only the parts you listed are counted. The bus factor under it is the size of the smallest group whose leaving would leave more than half of the parts with nobody. Both come from your answers, so they are an estimate. The code is in `quick.js`.

## Measure it from your code

1. In your repository, run:

   ```
   git log --no-merges -M --format="@%aN|%as" --name-status > team.txt
   ```

   The file holds names, dates and file paths. It holds no code.

2. Open `index.html` and drop `team.txt` on it.

You get the bus factor, the share of files known to one person or to nobody still active, and the folders where that risk sits. Untick a person to see what changes without them, which folders they should hand over first and who to ask. You can copy that handover plan as Markdown.

Or use the hosted version: https://newwavedevs.com/bus-factor/

## How the code check counts

Authorship follows [Avelino, Passos, Hora and Valente, "A Novel Approach for Estimating Truck Factors", ICPC 2016](https://arxiv.org/abs/1604.06766):

- A person's score for a file is `3.293 + 1.098 * FA + 0.164 * DL - 0.321 * ln(1 + AC)`. FA is 1 if they created the file, DL is how many times they changed it, and AC is how many times others did.
- They count as an author if the score is at least 3.293 and above 75% of the best score for that file.
- The person with the most files is removed, again and again, until fewer than half of the files have an author left. The number of people removed is the bus factor.

What we changed:

- People with no commits in the 6 months before the newest commit in the file (adjustable) are treated as gone from the start.
- If nobody reaches the threshold for a file, the person with the best score counts as its author.
- People are matched by name, so use a [.mailmap](https://git-scm.com/docs/gitmailmap) if someone commits under two names.

Bots, commits authored by an AI agent's own account, dependencies, database migrations and files that are not source code are left out. Any folder named `build`, `dist`, `out`, `vendor` or `generated` is skipped too.

## What it cannot see

Reviewers who rarely commit, pair programming, and whether anyone read the AI-written code they committed. Every file weighs the same. Use the number as a reason to look closer. It should not be used to judge how well anyone works.

## Data: 93 open source projects

[`data/open-source-bus-factor-2026.csv`](data/open-source-bus-factor-2026.csv) has the same calculation for 93 open source projects that web product teams build on, measured on 24 December 2026. In 78 of them the bus factor is 1 or 0 when a person counts as gone after 12 months without a commit.

The projects were chosen by hand, so they do not stand for all open source. One of the 93, Terraform, has been source available under the Business Source License since 2023. It is kept because product teams use it. Only files moved without changes were followed as renames, which can make a project look riskier than it is. A 0 does not mean a project is abandoned.

"12 months" treats a person as gone after 12 months without a commit. "All time" treats nobody as gone.

| Project | Bus factor, 12 months | Bus factor, all time | Files known to one active person |
|---|---|---|---|
| angular/angular | 3 | 9 | 63% |
| ansible/ansible | 1 | 5 | 67% |
| ant-design/ant-design | 2 | 3 | 74% |
| axios/axios | 1 | 1 | 84% |
| babel/babel | 0 | 3 | 43% |
| benoitc/gunicorn | 1 | 1 | 73% |
| celery/celery | 0 | 1 | 22% |
| colinhacks/zod | 1 | 1 | 93% |
| composer/composer | 1 | 1 | 82% |
| curl/curl | 2 | 2 | 65% |
| date-fns/date-fns | 1 | 2 | 99% |
| django/django | 0 | 9 | 22% |
| docker/compose | 1 | 1 | 81% |
| elastic/logstash | 0 | 7 | 33% |
| elixir-ecto/ecto | 1 | 1 | 85% |
| encode/django-rest-framework | 0 | 1 | 3% |
| encode/httpx | 0 | 1 | 0% |
| eslint/eslint | 0 | 4 | 44% |
| evanw/esbuild | 1 | 1 | 100% |
| expo/expo | 6 | 7 | 88% |
| expressjs/express | 0 | 2 | 1% |
| fastapi/fastapi | 1 | 1 | 87% |
| FasterXML/jackson-databind | 1 | 1 | 94% |
| fastify/fastify | 0 | 6 | 42% |
| gin-gonic/gin | 0 | 3 | 11% |
| go-gorm/gorm | 1 | 1 | 90% |
| grafana/grafana | 23 | 33 | 82% |
| guzzle/guzzle | 1 | 1 | 63% |
| hashicorp/terraform | 0 | 4 | 39% |
| heartcombo/devise | 0 | 2 | 6% |
| hibernate/hibernate-orm | 2 | 3 | 74% |
| hotwired/stimulus | 0 | 2 | 26% |
| hotwired/turbo | 0 | 4 | 23% |
| jestjs/jest | 1 | 7 | 56% |
| junit-team/junit-framework | 2 | 3 | 61% |
| Kludex/uvicorn | 1 | 2 | 62% |
| labstack/echo | 1 | 2 | 80% |
| laravel/framework | 2 | 8 | 68% |
| lodash/lodash | 1 | 1 | 100% |
| memcached/memcached | 1 | 1 | 84% |
| microsoft/playwright | 2 | 2 | 81% |
| mui/material-ui | 1 | 2 | 55% |
| nestjs/nest | 1 | 1 | 84% |
| nginx/nginx | 0 | 1 | 23% |
| numpy/numpy | 1 | 9 | 57% |
| pallets/flask | 1 | 1 | 79% |
| pandas-dev/pandas | 1 | 3 | 62% |
| phoenixframework/phoenix | 1 | 3 | 58% |
| pmndrs/zustand | 1 | 3 | 55% |
| prettier/prettier | 1 | 2 | 71% |
| prometheus/prometheus | 1 | 12 | 57% |
| psf/requests | 0 | 3 | 46% |
| puma/puma | 1 | 4 | 56% |
| pydantic/pydantic | 1 | 1 | 92% |
| pytest-dev/pytest | 1 | 4 | 57% |
| rabbitmq/rabbitmq-server | 1 | 4 | 74% |
| radix-ui/primitives | 1 | 1 | 89% |
| rails/rails | 1 | 18 | 49% |
| react-hook-form/react-hook-form | 1 | 1 | 84% |
| react/react | 0 | 6 | 44% |
| react/react-native | 7 | 16 | 71% |
| redis/redis | 0 | 3 | 35% |
| redis/redis-py | 1 | 3 | 58% |
| reduxjs/redux | 1 | 2 | 52% |
| reduxjs/redux-toolkit | 1 | 2 | 75% |
| remix-run/react-router | 2 | 2 | 84% |
| rollup/rollup | 1 | 1 | 71% |
| rspec/rspec-rails | 0 | 4 | 21% |
| rubocop/rubocop | 1 | 6 | 60% |
| ruby-grape/grape | 1 | 1 | 82% |
| sequelize/sequelize | 0 | 3 | 41% |
| serde-rs/serde | 1 | 1 | 71% |
| Shopify/liquid | 0 | 3 | 16% |
| sidekiq/sidekiq | 1 | 1 | 83% |
| socketio/socket.io | 1 | 1 | 96% |
| spf13/cobra | 0 | 4 | 35% |
| spring-projects/spring-boot | 2 | 2 | 78% |
| sqlalchemy/sqlalchemy | 1 | 1 | 92% |
| storybookjs/storybook | 3 | 4 | 80% |
| sveltejs/svelte | 2 | 3 | 71% |
| symfony/symfony | 2 | 7 | 73% |
| tailwindlabs/tailwindcss | 1 | 1 | 81% |
| TanStack/query | 1 | 1 | 81% |
| tokio-rs/axum | 1 | 1 | 89% |
| tokio-rs/tokio | 1 | 2 | 65% |
| typeorm/typeorm | 0 | 3 | 34% |
| vercel/swr | 1 | 3 | 52% |
| vitejs/vite | 1 | 6 | 58% |
| vitest-dev/vitest | 1 | 2 | 85% |
| vuejs/core | 1 | 1 | 89% |
| vuejs/pinia | 1 | 1 | 94% |
| vuejs/router | 1 | 1 | 99% |
| webpack/webpack | 1 | 1 | 90% |

## Tests

See [`test/README.md`](test/README.md).

## License

Code: [MIT](LICENSE). Data: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Geist fonts are under the [SIL Open Font License](https://openfontlicense.org/).

The scripts and this text were written with Claude Code.

Made by [New Wave Devs](https://newwavedevs.com/), an IT staff augmentation company.
