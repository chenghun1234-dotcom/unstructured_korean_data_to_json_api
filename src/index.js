export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Serve static assets if applicable (handled by wrangler dev/deploy with [site])
    if (url.pathname === "/" || url.pathname.includes(".")) {
      return env.ASSETS ? await env.ASSETS.fetch(request) : new Response("Not Found", { status: 404 });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Only POST requests allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" }
      });
    }

    try {
      const { text } = await request.json();

      if (!text) {
        return new Response(JSON.stringify({ error: "Text field is required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }

      // 1. Prepare Workers AI prompt
      const systemPrompt = `You are a Korean data extraction expert. 
Extract key information from the provided unstructured Korean text and format it as a valid JSON object.
Ensure all values are correctly typed (numbers for amounts, strings for names).
Refine Korean specific formats:
- Business Numbers: XXX-XX-XXXXX
- Monetary values: Remove "원", "VAT 포함" and convert to Number.
Return ONLY the JSON object. Do not include any explanation or markdown formatting like \`\`\`json.`;

      const response = await env.AI.run("@cf/meta/llama-3-8b-instruct", {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `다음 텍스트에서 정보를 추출해:\n${text}` }
        ]
      });

      let resultText = response.response || response;
      
      // Post-processing: Remove markdown code blocks if any
      resultText = resultText.replace(/```json/g, "").replace(/```/g, "").trim();

      // Post-processing: Korean Specific Regex Corrections
      // 1. Business Number Validation/Correction
      const bizNumRegex = /\d{3}-\d{2}-\d{5}/g;
      
      // 2. Amount Cleaning (Simplified example - in a real world scenario you'd parse the JSON first)
      // For now, let's try to parse the JSON and then apply cleaning to fields that look like amounts
      let jsonResult;
      try {
        jsonResult = JSON.parse(resultText);
        
        // Deep cleaning of the JSON object
        jsonResult = cleanDeep(jsonResult);
      } catch (e) {
        // Fallback: If JSON parsing fails, try to extract JSON using regex or return error
        const jsonMatch = resultText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            jsonResult = JSON.parse(jsonMatch[0]);
            jsonResult = cleanDeep(jsonResult);
          } catch (e2) {
            return new Response(JSON.stringify({ error: "Failed to parse AI output as JSON", raw: resultText }), { status: 500 });
          }
        } else {
          return new Response(JSON.stringify({ error: "AI failed to generate structural data", raw: resultText }), { status: 500 });
        }
      }

      return new Response(JSON.stringify(jsonResult, null, 2), {
        headers: { 
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*"
        }
      });

    } catch (err) {
      return new Response(JSON.stringify({ error: err.message }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }
  }
};

/**
 * Recursively cleans extracted data
 */
function cleanDeep(obj) {
  if (typeof obj !== "object" || obj === null) return obj;

  for (const key in obj) {
    if (typeof obj[key] === "string") {
      // Clean monetary strings: "15,000원" -> 15000
      if (obj[key].includes("원") || obj[key].includes("VAT")) {
        const numeric = obj[key].replace(/[^0-9]/g, "");
        if (numeric) obj[key] = parseInt(numeric, 10);
      }
      
      // Ensure business number format (if it looks like one)
      const bizMatch = obj[key].match(/\d{10}/);
      if (bizMatch && !obj[key].includes("-")) {
        const val = bizMatch[0];
        obj[key] = `${val.slice(0,3)}-${val.slice(3,5)}-${val.slice(5)}`;
      }
    } else if (typeof obj[key] === "object") {
      obj[key] = cleanDeep(obj[key]);
    }
  }
  return obj;
}
