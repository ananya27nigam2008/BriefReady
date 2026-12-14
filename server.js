const express = require("express");
const path = require("path");
const app = express();
app.use(express.json({limit:"80kb"}));
app.use(express.static(__dirname));
app.get("/api/health", (_req,res)=>res.json({ok:true,aiConfigured:Boolean(process.env.GEMINI_API_KEY)}));
app.post("/api/analyze", async (req,res)=>{
  const request = typeof req.body?.request === "string" ? req.body.request.trim() : "";
  if (!request) return res.status(400).json({error:"Add a project request before analysing."});
  if (request.length > 12000) return res.status(413).json({error:"Please keep the request under 12,000 characters."});
  if (!process.env.GEMINI_API_KEY) return res.status(503).json({error:"AI analysis is not configured yet. Add GEMINI_API_KEY in the hosting service's private Variables settings. Rule-based analysis is still available."});
  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key="+encodeURIComponent(process.env.GEMINI_API_KEY), {
      method:"POST", headers:{"Content-Type":"application/json"},
      body:JSON.stringify({contents:[{role:"user",parts:[{text:
"You are BriefReady, a careful project analyst. Analyse the user's project request. Never invent details. Distinguish exact stated facts from inferences and unknowns. Identify contradictions, missing dependencies, vague terms, deadline/budget risks, and questions. Return ONLY valid JSON with this schema: {summary, requirements:[{category,value,evidence,status}], missing:[], vague:[], conflicts:[{issue,evidence,risk}], dependencies:[], risks:[{risk,reason,severity}], questions:[], brief}. Requirement status must be stated or unclear. Categories: Platform, Deadline, Budget, Audience, Deliverables, Features, Responsibilities, Other. Evidence must be an exact short quote. If no evidence exists, do not fabricate a quote. Flag uncertainty explicitly.\nPROJECT REQUEST:\n"+request }]}],generationConfig:{temperature:0.2,responseMimeType:"application/json"} })
    });
    const payload = await response.json();
    if (!response.ok) return res.status(502).json({error:payload.error?.message || "The AI provider could not complete the analysis. Try again."});
    const raw = payload.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") || "";
    const result = JSON.parse(raw);
    return res.json({result,model:"gemini-2.5-flash"});
  } catch (e) {
    return res.status(502).json({error:"AI analysis failed. Check the server configuration and try again."});
  }
});
const port=process.env.PORT||3000;
app.listen(port,"0.0.0.0",()=>console.log("BriefReady listening on "+port));