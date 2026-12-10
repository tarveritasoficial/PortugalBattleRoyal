// Lists INE indicator names/dimensions in a code range (discovery helper).
import { writeFile } from "node:fs/promises";
const out = [];
for (let n = 10300; n <= 10520; n++) {
  const code = String(n).padStart(7, "0");
  try {
    const r = await fetch(`https://www.ine.pt/ine/json_indicador/pindicaMeta.jsp?varcd=${code}&lang=PT`, { signal: AbortSignal.timeout(60000) });
    const m = (await r.json())[0];
    if (m?.IndicadorNome && /Recenseamento agr/i.test(m.IndicadorNome)) {
      const dims = m.Dimensoes?.Descricao_Dim?.map(d => d.abrv) ?? [];
      const cats = {};
      for (const group of m.Dimensoes?.Categoria_Dim ?? []) for (const [k, v] of Object.entries(group)) {
        if (!/^Dim_Num(1|2)_/.test(k)) cats[k] = v[0]?.categ_dsg;
      }
      out.push({ code, name: m.IndicadorNome, dims, cats });
    }
  } catch (error) { out.push({ code, error: error.message }); }
}
await writeFile("ine-discovery.json", JSON.stringify(out, null, 1));
