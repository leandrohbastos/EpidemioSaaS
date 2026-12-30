import { runTests } from '../src/lib/triage/__tests__/engine.test';
import { runLote1 } from '../src/lib/triage/__tests__/lote1.test';

const res = runTests();
const falhasLote1 = runLote1();
if (res.failed > 0 || falhasLote1 > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
