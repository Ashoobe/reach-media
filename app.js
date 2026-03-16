const apiCatalog = {
  General: [
    { name: "GetOrganization", path: "/organization" },
    { name: "GetSites", path: "/sites" },
    { name: "GetCenters", path: "/centers" },
    { name: "GetSeasons", path: "/seasons" },
    { name: "GetSkills", path: "/skills" },
    { name: "GetStates", path: "/states" },
    { name: "GetGenders", path: "/genders" }
  ],
  Activity: [
    { name: "GetActivities", path: "/activities" },
    { name: "GetActivityDetail", path: "/activities/{activity_id}" },
    { name: "GetActivityCategories", path: "/activitycategories" },
    { name: "GetActivityFees", path: "/activities/{activity_id}/fees" },
    { name: "GetActivityEnrollment", path: "/activityenrollment" },
    { name: "GetActivityDates", path: "/activitydates" }
  ],
  Customer: [
    { name: "GetCustomers", path: "/customers" },
    { name: "GetCustomQuestions", path: "/customquestions" },
    { name: "GetCustomQuestionAnswers", path: "/customquestionanswers" },
    { name: "GetFamilyMembers", path: "/familymembers" },
    { name: "PostCustomers", path: "/customers" }
  ],
  Facility: [
    { name: "GetFacilities", path: "/facilities" },
    { name: "GetFacilityDetail", path: "/facilities/{facility_id}" },
    { name: "GetFacilityTypes", path: "/facilitytypes" },
    { name: "GetScheduleTypes", path: "/scheduletypes" },
    { name: "GetEventTypes", path: "/eventtypes" },
    { name: "GetFacilitySchedules", path: "/facilityschedules" },
    { name: "GetInstructorSchedules", path: "/instructorschedules" }
  ],
  Financial: [
    { name: "GetRefunds", path: "/refunds" }
  ],
  "Flex Registration": [
    { name: "GetFlexRegPrograms", path: "/flexregprograms" },
    { name: "GetFlexRegProgramDetail", path: "/flexregprograms/{program_id}" },
    { name: "GetFlexRegEnrollment", path: "/flexregenrollment" }
  ],
  Membership: [
    { name: "GetMembershipPackages", path: "/membershippackages" },
    { name: "GetMemberships", path: "/memberships" },
    { name: "GetMembershipUsages", path: "/membershipusages" }
  ]
};

const categorySelect = document.getElementById("categorySelect");
const endpointSelect = document.getElementById("endpointSelect");
const endpointPath = document.getElementById("endpointPath");
const categoryList = document.getElementById("categoryList");

function initializeCatalog() {
  const categories = Object.keys(apiCatalog);

  categories.forEach((cat) => {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    categorySelect.appendChild(option);

    const item = document.createElement("li");
    item.textContent = `${cat} (${apiCatalog[cat].length} sample endpoints)`;
    categoryList.appendChild(item);
  });

  categorySelect.addEventListener("change", fillEndpoints);
  endpointSelect.addEventListener("change", () => {
    const endpoint = getCurrentEndpoint();
    endpointPath.value = endpoint?.path || "";
  });

  fillEndpoints();
}

function fillEndpoints() {
  endpointSelect.innerHTML = "";
  const selectedCategory = categorySelect.value;
  const list = apiCatalog[selectedCategory] || [];

  list.forEach((entry, idx) => {
    const option = document.createElement("option");
    option.value = String(idx);
    option.textContent = `${entry.name}  (${entry.path})`;
    endpointSelect.appendChild(option);
  });

  const endpoint = getCurrentEndpoint();
  endpointPath.value = endpoint?.path || "";
}

function getCurrentEndpoint() {
  const selectedCategory = categorySelect.value;
  const list = apiCatalog[selectedCategory] || [];
  const selectedIndex = Number(endpointSelect.value || 0);
  return list[selectedIndex];
}

function safeJsonParse(input, fallback) {
  if (!input.trim()) return fallback;
  try {
    return JSON.parse(input);
  } catch {
    throw new Error("Invalid JSON format.");
  }
}

async function sha256Hex(message) {
  const data = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const bytes = Array.from(new Uint8Array(hashBuffer));
  return bytes.map((value) => value.toString(16).padStart(2, "0")).join("");
}

async function buildAuthQuery() {
  const apiKey = document.getElementById("apiKey").value.trim();
  const secretCode = document.getElementById("secretCode").value.trim();
  const includeSignature = document.getElementById("useSignature").checked;
  const authQuery = {};

  if (!apiKey) {
    return authQuery;
  }

  authQuery.api_key = apiKey;

  if (includeSignature) {
    if (!secretCode) {
      throw new Error("Secret code is required when ActiveNet signature is enabled.");
    }
    const timestamp = Math.floor(Date.now() / 1000).toString();
    authQuery.sig = await sha256Hex(apiKey + secretCode + timestamp);
  }

  return authQuery;
}

async function buildUrl() {
  const baseUrl = document.getElementById("baseUrl").value.trim().replace(/\/$/, "");
  const path = endpointPath.value.trim();
  const queryObj = safeJsonParse(document.getElementById("queryJson").value, {});
  const authQuery = await buildAuthQuery();

  if (!baseUrl) throw new Error("Base URL is required.");
  if (!path.startsWith("/")) throw new Error("Endpoint path must start with '/'.");

  const url = new URL(baseUrl + path);
  Object.entries(queryObj).forEach(([key, value]) => {
    if (value !== undefined && value !== null && `${value}`.length > 0) {
      url.searchParams.set(key, String(value));
    }
  });

  Object.entries(authQuery).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  return url;
}

function buildHeaders() {
  const headers = {
    "Content-Type": "application/json"
  };
  const limit = document.getElementById("limit").value.trim();

  if (limit) {
    headers.page_info = JSON.stringify({
      total_records_per_page: Number(limit),
      page_number: 1
    });
  }

  const includeSignature = document.getElementById("useSignature").checked;
  if (includeSignature) {
    return headers;
  }

  const apiKey = document.getElementById("apiKey").value.trim();
  const secretCode = document.getElementById("secretCode").value.trim();
  const apiKeyHeader = document.getElementById("apiKeyHeader").value.trim();
  const secretHeader = document.getElementById("secretHeader").value.trim();

  if (apiKey && apiKeyHeader) headers[apiKeyHeader] = apiKey;
  if (secretCode && secretHeader) headers[secretHeader] = secretCode;

  return headers;
}

async function executeRequest(targetUrl, init) {
  const useProxy = document.getElementById("useProxy").checked;

  if (!useProxy) {
    const directResponse = await fetch(targetUrl, init);
    const directText = await directResponse.text();
    return {
      status: directResponse.status,
      statusText: directResponse.statusText,
      body: directText
    };
  }

  const proxyUrl = document.getElementById("proxyUrl").value.trim();
  if (!proxyUrl) {
    throw new Error("Proxy URL is required when local proxy is enabled.");
  }

  const proxyResponse = await fetch(proxyUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      targetUrl: targetUrl.toString(),
      method: init.method,
      headers: init.headers,
      body: init.body || ""
    })
  });

  const proxyPayloadText = await proxyResponse.text();
  let proxyPayload;
  try {
    proxyPayload = JSON.parse(proxyPayloadText);
  } catch {
    throw new Error(`Proxy returned invalid JSON: ${proxyPayloadText}`);
  }

  if (!proxyResponse.ok) {
    throw new Error(proxyPayload.error || "Proxy request failed.");
  }

  if (proxyPayload.error) {
    throw new Error(proxyPayload.error);
  }

  return {
    status: proxyPayload.status,
    statusText: proxyPayload.statusText,
    body: proxyPayload.body || ""
  };
}

async function sendRequest() {
  const statusText = document.getElementById("statusText");
  const requestUrlEl = document.getElementById("requestUrl");
  const responseBox = document.getElementById("responseBox");
  const method = document.getElementById("httpMethod").value;

  try {
    statusText.textContent = "Sending...";
    const url = await buildUrl();
    requestUrlEl.textContent = `${method} ${url.toString()}`;

    const headers = buildHeaders();
    const init = { method, headers };

    if (["POST", "PUT", "PATCH"].includes(method)) {
      init.body = JSON.stringify(safeJsonParse(document.getElementById("bodyJson").value, {}));
    }

    const response = await executeRequest(url, init);

    let formatted = response.body;
    try {
      formatted = JSON.stringify(JSON.parse(response.body), null, 2);
    } catch {
      // keep plain text
    }

    statusText.textContent = `${response.status} ${response.statusText}`;
    responseBox.textContent = formatted;
  } catch (error) {
    statusText.textContent = "Error";
    responseBox.textContent = error.message;
  }
}

async function copyCurl() {
  try {
    const method = document.getElementById("httpMethod").value;
    const url = (await buildUrl()).toString();
    const headers = buildHeaders();

    const headerArgs = Object.entries(headers)
      .map(([key, value]) => `-H "${key}: ${String(value).replace(/"/g, '\\"')}"`)
      .join(" ");

    let command = `curl -X ${method} "${url}" ${headerArgs}`;
    if (["POST", "PUT", "PATCH"].includes(method)) {
      const bodyObj = safeJsonParse(document.getElementById("bodyJson").value, {});
      command += ` -d "${JSON.stringify(bodyObj).replace(/"/g, '\\"')}"`;
    }

    await navigator.clipboard.writeText(command);
    document.getElementById("statusText").textContent = "cURL copied";
  } catch (error) {
    document.getElementById("statusText").textContent = `Copy failed: ${error.message}`;
  }
}

document.getElementById("sendBtn").addEventListener("click", sendRequest);
document.getElementById("copyCurlBtn").addEventListener("click", copyCurl);

initializeCatalog();
