import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeStudyPack, parseModelJson } from '../src/utils/studyPack.js';

test('normalizes a generated study pack and drops malformed items', () => {
  const result = normalizeStudyPack({
    summary: { overview: 'A useful overview.', keyPoints: [' Point one ', '', 3], takeaways: ['Remember this.'] },
    importantTerms: [{ term: 'API', definition: 'A programming interface.' }, { term: '', definition: 'Missing term' }],
    flashcards: [{ question: 'What is an API?', answer: 'A programming interface.' }, null],
    quiz: [{ question: 'Which is correct?', options: ['A', 'B', 'C', 'D'], answerIndex: 2, explanation: 'Because C.' }],
  });

  assert.equal(result.summary.overview, 'A useful overview.');
  assert.deepEqual(result.summary.keyPoints, ['Point one']);
  assert.equal(result.importantTerms.length, 1);
  assert.equal(result.flashcards.length, 1);
  assert.equal(result.quiz[0].answerIndex, 2);
});

test('drops a question with an invalid answer index', () => {
  const result = normalizeStudyPack({ quiz: [{ question: 'Q?', options: ['A', 'B'], answerIndex: 9 }] });
  assert.equal(result.quiz.length, 0);
});

test('parses JSON wrapped in a markdown code fence', () => {
  assert.deepEqual(parseModelJson('```json\n{"ok":true}\n```'), { ok: true });
});

test('rejects malformed model JSON', () => {
  assert.throws(() => parseModelJson('not json'), SyntaxError);
});
