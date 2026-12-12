// Run by .github/workflows/pr-conventions.yml through actions/github-script.
// Keep the conventions in sync with CONTRIBUTING.md.

const BRANCH_TYPES = ['feat', 'fix', 'refactor', 'docs', 'chore'];
const COMMIT_TYPES = [...BRANCH_TYPES, 'revert', 'style', 'test', 'wip'];
const MAX_TITLE_LENGTH = 72;

/** `<type>/<issue>-<short-description>`, e.g. `feat/12-find-replace`. */
const BRANCH_RE = new RegExp(
  `^(${BRANCH_TYPES.join('|')})/(\\d+)-[a-z0-9]+(-[a-z0-9]+)*$`,
);

/** `<type>(#<issue>): <lowercase description>`, e.g. `feat(#12): add x`. */
const TITLE_RE = new RegExp(`^(${COMMIT_TYPES.join('|')})\\(#(\\d+)\\): [a-z]`);

const LINK_QUERY = `
  query ($owner: String!, $repo: String!, $issue: Int!, $pr: Int!) {
    repository(owner: $owner, name: $repo) {
      issue(number: $issue) { id }
      pullRequest(number: $pr) {
        closingIssuesReferences(first: 50) { nodes { number } }
      }
    }
  }`;

const LINK_MUTATION = `
  mutation ($issueId: ID!, $prIds: [ID!]!) {
    addCloseIssueReferences(input: { issueId: $issueId, pullRequestIds: $prIds }) {
      clientMutationId
    }
  }`;

/**
 * Checks the pull request's branch name and title, and links the PR to the
 * issue from its branch name so the issue closes on merge.
 * @param {{ github: any, context: any, core: any }} toolkit the objects
 *   actions/github-script provides.
 */
export async function run({ github, context, core }) {
  const pr = context.payload.pull_request;
  const branch = pr.head.ref;
  const title = pr.title;
  const errors = [];

  const branchMatch = branch.match(BRANCH_RE);
  if (!branchMatch) {
    errors.push(
      `Branch "${branch}" should look like <type>/<issue>-<short-description>, ` +
        `e.g. feat/12-find-replace. Types: ${BRANCH_TYPES.join(', ')}.`,
    );
  }

  const titleMatch = title.match(TITLE_RE);
  if (!titleMatch) {
    errors.push(
      `PR title "${title}" should look like <type>(#<issue>): <description>, ` +
        `e.g. feat(#12): add find and replace. It becomes the commit on master.`,
    );
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.push(
      `PR title is ${title.length} characters; keep it under ${MAX_TITLE_LENGTH}.`,
    );
  }

  if (branchMatch && titleMatch && branchMatch[2] !== titleMatch[2]) {
    errors.push(
      `Branch refers to #${branchMatch[2]} but the title refers to #${titleMatch[2]}.`,
    );
  }

  // Link the PR to the branch's issue so it closes on merge.
  const issueNumber = branchMatch && Number(branchMatch[2]);
  if (issueNumber) {
    try {
      const { repository } = await github.graphql(LINK_QUERY, {
        ...context.repo,
        issue: issueNumber,
        pr: pr.number,
      });
      const linked = repository.pullRequest.closingIssuesReferences.nodes;
      if (!repository.issue) {
        core.warning(`Could not link issue #${issueNumber}: it doesn't exist.`);
      } else if (linked.some((node) => node.number === issueNumber)) {
        core.info(`This PR is already linked to #${issueNumber}.`);
      } else {
        await github.graphql(LINK_MUTATION, {
          issueId: repository.issue.id,
          prIds: [pr.node_id],
        });
        core.notice(`Linked this PR to #${issueNumber}; it closes on merge.`);
      }
    } catch (error) {
      core.warning(`Could not link issue #${issueNumber}: ${error.message}`);
    }
  }

  if (errors.length > 0) {
    core.setFailed(errors.join('\n'));
  }
}
