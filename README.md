# Bus Factor Check

What happens to your code if your best engineer leaves? Run one git command, open the page and see how much of the codebase only one person knows.

Everything runs in the browser. The file with your history is not uploaded, and there are no dependencies.

## Use it

1. In your repository, run:

   ```
   git log --no-merges -M --format="@%aN|%as" --name-status > team.txt
   ```

   The file holds names, dates and file paths. It holds no code.

2. Open `index.html` and drop `team.txt` on it.

You get the bus factor, the share of files known to one person or to nobody still active, and the folders where that risk sits. Untick a person to see what changes without them.

## How it counts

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

## Tests

See [`test/README.md`](test/README.md).

## License

Code: [MIT](LICENSE). Data: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The Geist fonts are under the [SIL Open Font License](https://openfontlicense.org/).

Made by [New Wave Devs](https://newwavedevs.com/), an IT staff augmentation company.
