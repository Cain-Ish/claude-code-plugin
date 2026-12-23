// (G): where one thing is handled in v1's code, asked twice in other words. `file` is the one right answer, read in the code beforehand.
export const QUESTIONS = [
  { id: 'vector', file: 'mcp/src/tools/episodic-search.ts',
    ask: ['Where is the code that shrinks an embedding of a past conversation to one byte per dimension before it is stored?', "Which file turns a conversation's float vector into the compact 8-bit form that its search index keeps?"] },
  { id: 'habit', file: 'scripts/merge-persona-signals.sh',
    ask: ['Where is it decided that a habit of the user, seen in enough separate sessions, becomes a lasting preference?', 'Which file holds the threshold after which a repeatedly observed user preference is promoted for good?'] },
  { id: 'cache', file: 'scripts/sb-prune-archives.sh',
    ask: ['Where are cached vectors removed for wiki pages that no longer exist on disk?', 'Which file cleans the embedding cache of entries whose page was renamed or deleted?'] },
  { id: 'root', file: 'mcp/src/tools/codemap/scan-sources.ts',
    ask: ["Where does the code map refuse to run on a folder such as the user's home directory?", 'Which file holds the test of whether a directory is a real project, so that a scratch or home folder is never mapped?'] },
  { id: 'unique', file: 'scripts/wiki-forget-candidates.sh',
    ask: ['Where is a wiki page kept from being archived because it is the only page that answers a search on its own topic?', 'Which file picks the pages to forget, and drops from that list a page nothing else could stand in for?'] },
  { id: 'restore', file: 'mcp/src/tools/buddy-config.ts',
    ask: ["Where is the user's earlier status line put back when they uninstall the buddy?", 'Which file edits the Claude settings to remove the buddy and bring back the status line command that was there before?'] },
  { id: 'keys', file: 'mcp/src/tools/knowledge-validate.ts',
    ask: ['Where is a wiki page repaired when its front matter has the same key twice?', 'Which file collapses a repeated front matter field, such as a second `updated:`, to its last value?'] },
  { id: 'conflict', file: 'scripts/merge-edges.sh',
    ask: ['Where is a new relation between two wiki pages checked, as it is written, against relations that say the opposite?', 'Which file notices at write time that an added graph edge clashes with one already in the log?'] },
  { id: 'rank', file: 'mcp/src/tools/knowledge-search.ts',
    ask: ['Where is the score computed for how well the words of a query match a wiki page?', 'Which file implements the term-frequency ranking of wiki pages for a search?'] },
  { id: 'subagent', file: 'scripts/subagent-capture.sh',
    ask: ["Where is a finished subagent's result saved, so that it can be found later?", "Which file archives what a subagent returned, and leaves out the plugin's own agents?"] },
];
// for the smoke only, never counted
export const SPARE = { id: 'spare', file: 'mcp/src/tools/minhash.ts',
  ask: ['Where is the likeness of two wiki texts estimated without embeddings?', 'Which file computes the signature that finds near-duplicate pages offline?'] };
