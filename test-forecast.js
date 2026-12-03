"use strict";
const a=require("node:assert/strict");
const {forecast}=require("./cockpit");
const pools=[["Aster","Kestrel","Maple"],["Moth","Birch"],["Kestrel","Cedar"],["Dawn","Echo"],["Fern","Grove"]];
const enemy=["Ash","Bee","Fox","Hare","Ivy"], none=new Set(), bans=new Set(["Maple"]);
const planA=["Kestrel","Moth","Cedar","Dawn","Fern"],planB=["Aster","Moth","Cedar","Dawn","Fern"];
a.equal(forecast(pools,none,bans,planA,enemy).lineup,null);
a.deepEqual(forecast(pools,none,bans,planA,enemy).bottleneck.roles,["Mid"]);
const next=forecast(pools,none,bans,planB,enemy);
a.equal(next.lineup[0],"Maple");
a.equal(next.lineup[2],"Kestrel");
a.throws(()=>forecast(pools,none,bans,planB,["Kestrel","Bee","Cedar","Hare","Ivy"]),/distinct/);
a.throws(()=>forecast(pools,new Set(["Aster"]),bans,planB,enemy),/already played/);
a.throws(()=>forecast(pools,none,bans,["Ash2",...planB.slice(1)],enemy),/reserve/);
a.throws(()=>forecast(pools,none,bans,["Maple",...planB.slice(1)],enemy),/banned/);
// Opponent's legal pick can consume a needed future reserve.
a.equal(forecast(pools,none,bans,planB,["Kestrel",...enemy.slice(1)]).lineup,null);
console.log("9 forecast cases passed");
