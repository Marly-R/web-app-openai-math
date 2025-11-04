// Variables globales
let OPENAI_API_KEY = ""; // ahora se cargará dinámicamente desde MockAPI

const btnEvaluate = document.getElementById("btnEvaluate");
const btnClear = document.getElementById("btnClear");
const operationInput = document.getElementById("operationInput");
const statusMessage = document.getElementById("statusMessage");
const resultValue = document.getElementById("resultValue");
const resultLatex = document.getElementById("resultLatex");

// URL de tu MockAPI (ajústala con la que creaste)
const MOCKAPI_URL = "https://690a3d7e1a446bb9cc21e88c.mockapi.io/apiKeyOpenAI/1";

// Función para cargar la API Key desde MockAPI
async function fetchApiKey() {
  try {
    const response = await fetch(MOCKAPI_URL);
    if (!response.ok) {
      throw new Error(`Error HTTP ${response.status}`);
    }
    const data = await response.json();
    if (!data.apiKey) {
      throw new Error("No se encontró el campo apiKey en la respuesta de MockAPI");
    }
    OPENAI_API_KEY = data.apiKey;
    console.log("API Key cargada desde MockAPI:", OPENAI_API_KEY);
  } catch (err) {
    console.error("Error al cargar API Key desde MockAPI:", err);
    statusMessage.textContent = "No se pudo obtener la API Key de MockAPI.";
    statusMessage.classList.remove("text-muted");
    statusMessage.classList.add("text-danger");
  }
}

// Llamar a la función al cargar la página
fetchApiKey();

// Evento Evaluar operación
btnEvaluate.addEventListener("click", async () => {
  const operation = operationInput.value.trim();

  if (!operation) {
    statusMessage.textContent = "Escribe una operación primero.";
    statusMessage.classList.remove("text-muted");
    statusMessage.classList.add("text-danger");
    return;
  }

  if (!OPENAI_API_KEY) {
    statusMessage.textContent = "API Key no cargada aún. Intenta recargar la página.";
    statusMessage.classList.remove("text-muted");
    statusMessage.classList.add("text-danger");
    return;
  }

  statusMessage.textContent = "Consultando OpenAI...";
  statusMessage.classList.remove("text-danger");
  statusMessage.classList.add("text-muted");

  resultValue.innerHTML = '<span class="text-muted">Calculando…</span>';
  resultLatex.innerHTML = '<span class="text-muted">Calculando…</span>';

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${OPENAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: `
          Eres una calculadora matemática.
          Debes evaluar la siguiente operación de manera precisa.

          Reglas IMPORTANTES:
          - Responde ÚNICAMENTE un JSON válido.
          - El JSON debe tener exactamente estos campos:
            {
              "resultado": number,
              "latex": string
            }
          - "resultado" es el valor numérico final de la operación.
          - "latex" es una expresión en LaTeX que muestre la operación y el resultado.
          - NO uses bloques de código, NO uses \`\`\`, NO pongas la palabra json.
          - Responde solo el JSON, sin texto adicional.

          Operación: ${operation}
        `,
        temperature: 0,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Error HTTP:", response.status, errorText);
      throw new Error(`Error HTTP ${response.status}`);
    }

    const data = await response.json();
    console.log("Respuesta completa de OpenAI:", data);

    let rawText = data.output_text;
    if (!rawText && data.output && data.output[0]?.content?.[0]?.text) {
      rawText = data.output[0].content[0].text;
    }

    if (!rawText) throw new Error("No se encontró el texto de salida en la respuesta.");

    rawText = rawText.trim();
    if (rawText.startsWith("```")) {
      const firstNewline = rawText.indexOf("\n");
      if (firstNewline !== -1) rawText = rawText.slice(firstNewline + 1);
      if (rawText.endsWith("```")) rawText = rawText.slice(0, -3);
      rawText = rawText.trim();
    }

    const parsed = JSON.parse(rawText);
    const { resultado, latex } = parsed;

    if (resultado === undefined || typeof latex !== "string") {
      throw new Error("El JSON no contiene los campos 'resultado' y 'latex' correctamente.");
    }

    resultValue.textContent = resultado;
    resultLatex.innerHTML = `$$${latex}$$`;

    if (window.MathJax?.typesetPromise) {
      window.MathJax.typesetPromise();
    }

    statusMessage.textContent = "Operación evaluada correctamente ✅";
    statusMessage.classList.remove("text-danger");
    statusMessage.classList.add("text-success");
  } catch (err) {
    console.error(err);
    statusMessage.textContent = "Ocurrió un error al llamar a la API o parsear el JSON.";
    statusMessage.classList.remove("text-success", "text-muted");
    statusMessage.classList.add("text-danger");
    resultValue.innerHTML =
      '<span class="text-muted">Sin resultado por error…</span>';
    resultLatex.innerHTML =
      '<span class="text-muted">Sin resultado por error…</span>';
  }
});

// Evento Limpiar
btnClear.addEventListener("click", () => {
  operationInput.value = "";
  statusMessage.textContent = "";
  resultValue.innerHTML =
    '<span class="text-muted">Sin resultado aún…</span>';
  resultLatex.innerHTML =
    '<span class="text-muted">Sin resultado aún…</span>';
});

