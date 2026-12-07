const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
for(const name of ["map-ui.js","regional-map-ui.js"]){
  test(name+" selects operational platforms with dated source and outage disclosure",()=>{
    const code=fs.readFileSync("public/fall-color/national/"+name,"utf8");
    new vm.Script(code);
    assert.doesNotMatch(code,/VIIRS_SNPP_CorrectedReflectance_TrueColor/);
    assert.match(code,/satelliteLayer\("NOAA-21","NOAA-20"\)/);
    assert.match(code,/satelliteLayer\("NOAA-20","NOAA-21"\)/);
    assert.match(code,/NASA NOAA-21/);
    assert.match(code,/NASA NOAA-20/);
    assert.match(code,/requested .* UTC/);
    assert.match(code,/not a leaf-color measurement/);
    assert.match(code,/tileerror/);
  });
}
