// Reads how the Dynamics PIM behaves (read-only): forms, views, business rules, process stages, plugins, flows, roles.
// node behaviour.mjs  ->  dynamics/behaviour.json
import { writeFileSync } from 'node:fs';
import { connect } from './dynamics.mjs';

const T = process.env.DATAVERSE_START || 'zp_product';
const { getAll } = await connect();
const safe = (p) => getAll(p).catch((e) => [{ error: e.message.slice(0, 300) }]);

const forms = await safe(`systemforms?$filter=objecttypecode eq '${T}'&$select=name,type,formxml,formactivationstate,isdefault`);
const views = await safe(`savedqueries?$filter=returnedtypecode eq '${T}'&$select=name,querytype,isdefault,fetchxml,layoutxml,statecode`);
const processes = await safe(`workflows?$filter=primaryentity eq '${T}'&$select=name,category,type,statecode,mode,triggeroncreate,triggeronupdateattributelist,triggerondelete,clientdata,xaml,description`);
const stages = await safe(`processstages?$filter=primaryentitytypecode eq '${T}'&$select=stagename,stagecategory,_processid_value,clientdata`);
const filters = await safe(`sdkmessagefilters?$filter=primaryobjecttypecode eq '${T}'&$select=sdkmessagefilterid`);
const steps = (
  await Promise.all(
    filters.filter((f) => f.sdkmessagefilterid).map((f) => safe(`sdkmessageprocessingsteps?$filter=_sdkmessagefilterid_value eq ${f.sdkmessagefilterid}&$select=name,stage,mode,statecode,filteringattributes,description`)),
  )
).flat();
const flows = (await safe(`workflows?$filter=category eq 5&$select=name,statecode,clientdata,modifiedon`)).filter((f) => f.error || f.clientdata?.includes(T));
const roles = await safe(`roles?$select=name,_businessunitid_value&$filter=_parentroleid_value eq null`);

writeFileSync(new URL('./dynamics/behaviour.json', import.meta.url), JSON.stringify({ forms, views, processes, stages, steps, flows, roles }, null, 2));
console.log(
  Object.entries({ forms, views, processes, stages, steps, flows, roles })
    .map(([k, v]) => `${k}: ${v.length}${v[0]?.error ? ` (ERROR ${v[0].error.slice(0, 120)})` : ''}`)
    .join('\n'),
);
