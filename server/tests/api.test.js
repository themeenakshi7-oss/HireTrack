import 'dotenv/config';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'node:fs';
process.env.DATABASE_FILE = './data/test-hiretrack.db';
process.env.JWT_SECRET = 'test-secret';
const { app } = await import('../src/app.js');
const { db } = await import('../src/db.js');
let token = ''; let applicationId;
before(() => { db.exec('DELETE FROM interviews; DELETE FROM applications; DELETE FROM users;'); });
after(() => { db.close(); try { fs.rmSync('./data/test-hiretrack.db',{force:true}); fs.rmSync('./data/test-hiretrack.db-shm',{force:true}); fs.rmSync('./data/test-hiretrack.db-wal',{force:true}); } catch {} });
test('health endpoint responds', async () => { const r = await request(app).get('/api/health'); assert.equal(r.status,200); assert.equal(r.body.status,'ok'); });
test('registration validates password length', async () => { const r = await request(app).post('/api/auth/register').send({name:'Test',email:'test@example.com',password:'short'}); assert.equal(r.status,400); });
test('register, create application, list, and isolate private routes', async () => {
 const signup = await request(app).post('/api/auth/register').send({name:'Test User',email:'test@example.com',password:'long-password'});
 assert.equal(signup.status,201); token=signup.body.token;
 const created = await request(app).post('/api/applications').set('Authorization',`Bearer ${token}`).send({company:'Acme',title:'Frontend Developer',status:'Applied'});
 assert.equal(created.status,201); applicationId=created.body.id;
 const list = await request(app).get('/api/applications').set('Authorization',`Bearer ${token}`);
 assert.equal(list.status,200); assert.equal(list.body.length,1); assert.equal(list.body[0].company,'Acme');
 const noAuth = await request(app).get('/api/applications'); assert.equal(noAuth.status,401);
});
test('reject invalid status and support status update', async () => {
 const bad = await request(app).put(`/api/applications/${applicationId}`).set('Authorization',`Bearer ${token}`).send({status:'Unknown'}); assert.equal(bad.status,400);
 const good = await request(app).put(`/api/applications/${applicationId}`).set('Authorization',`Bearer ${token}`).send({status:'Interview'}); assert.equal(good.status,200); assert.equal(good.body.status,'Interview');
});
