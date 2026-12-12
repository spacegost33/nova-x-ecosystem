import test from 'node:test';
import assert from 'node:assert/strict';
import {ingest} from '../src/recorder-model.js';
import {routeStats} from '../src/activity-model.js';
const base=()=>({id:'test',type:'Run',date:'2026-12-12',elapsed:0,runningSince:1000,newSegment:true,points:[]});
const fix=(timestamp,longitude)=>({timestamp,coords:{latitude:12,longitude,accuracy:5,altitude:0}});
test('malformed location events are safely ignored',()=>{const d=ingest(base(),[null,{},fix(2000,77)]);assert.equal(d.points.length,1)});
test('stationary duplicate route points do not add time or distance',()=>{const points=[{lat:12,lon:77,time:1000,accuracy:5},{lat:12,lon:77,time:2000,accuracy:5}];const stats=routeStats(points);assert.equal(stats.distance,0);assert.equal(stats.seconds,0)});
test('tracking starts new segment after a long GPS gap',()=>{const d=ingest(base(),[fix(2000,77),fix(12000,77.0002),fix(90000,77.0004)]);assert.equal(d.points.at(-1).segment,true)});
