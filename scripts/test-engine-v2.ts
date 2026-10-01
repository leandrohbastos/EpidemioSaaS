import { runTests } from '../src/lib/triage/__tests__/engine.test';

const res = runTests();
if (res.failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
