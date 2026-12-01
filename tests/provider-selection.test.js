import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getProvider} from '../server/assistant.js';
test('Groq y OpenAI se seleccionan explícitamente sin cambiar Gemini',()=>{
 process.env.GROQ_API_KEY='test-key';process.env.OPENAI_API_KEY='test-key';process.env.GEMINI_API_KEY='test-key';
 try {
  process.env.RABBIT1_PROVIDER='groq';assert.match(getProvider('rabbit1').base,/api.groq.com/);
  process.env.RABBIT1_PROVIDER='openai';assert.match(getProvider('rabbit1').base,/api.openai.com/);
  assert.match(getProvider('rabbit2').base,/generativelanguage.googleapis.com/);
 }finally{for(const k of ['GROQ_API_KEY','OPENAI_API_KEY','GEMINI_API_KEY','RABBIT1_PROVIDER'])delete process.env[k];}
});
