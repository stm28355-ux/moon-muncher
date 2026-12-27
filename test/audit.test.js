// 見せる物の総点検（手順22）
import test from 'node:test';
import assert from 'node:assert/strict';
import { auditBoards, auditShown } from '../src/core/audit.js';
test('名前・印・説明・場所のつながりに、抜けがない', () => assert.deepEqual(auditShown(), []));
test('種で作る盤は、どれも始められる', () => assert.deepEqual(auditBoards(150).slice(0, 5), []));
