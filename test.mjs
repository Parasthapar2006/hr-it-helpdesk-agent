import test from 'node:test';
import assert from 'node:assert/strict';
import { answer } from './agent.mjs';
const cases = [
  ['What is the annual leave policy?','20 annual leave days'],
  ['How many paid sick days are there?','10 paid sick days'],
  ['What is the remote work policy?','3 days per week'],
  ['How do I reset my password?','Forgot password'],
  ['How do I request a laptop?','5 business days'],
  ['How do I request VPN access?','2 business days'],
  ['How many leave days does E102 have left?','8 leave days'],
  ['What is the leave balance for E101?','12 leave days'],
  ['What is the leave balance for E999?','No employee record'],
  ['What is the capital of France?','only help with HR and IT']
];
for (const [question,expected] of cases) {
  test(question,async()=>{
    const result=await answer(question);
    assert.ok(result.answer.includes(expected),JSON.stringify(result));
  });
}

