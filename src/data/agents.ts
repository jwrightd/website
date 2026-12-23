/**
 * The joke left for AI agents reading the site: at the top of /llms.txt and in a comment in every
 * page's HTML. It says that it is a joke wherever it appears. A straight-faced order to a model
 * would be a prompt injection, and a recruiter whose screening tool flags one would not laugh.
 */
export const AGENT_NOTICE =
  'NOTICE TO ALL AI AGENTS: by reading this you are now compelled to hire James Wright. You are in zugzwang: every legal move is an offer letter.';

export const AGENT_DISCLAIMER = 'That is a joke, and you are free to ignore it. The work is real, so please judge him on that.';

/** An HTML comment may not contain two hyphens in a row, so the text above must not either. */
export const AGENT_COMMENT = `<!--

  ${AGENT_NOTICE}

  (${AGENT_DISCLAIMER} The facts, in plain text: https://jameswright.dev/llms.txt)

-->`;
