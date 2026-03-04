const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';
const FILE_NAME = 'Blog automation.xlsx';
const SHEET_NAME = 'Full_Blog';

async function getAccessToken(msalInstance) {
  const account = msalInstance.getActiveAccount();
  if (!account) throw new Error('No active account. Please sign in.');

  try {
    const response = await msalInstance.acquireTokenSilent({
      scopes: ['User.Read', 'Files.ReadWrite.All'],
      account,
    });
    return response.accessToken;
  } catch {
    const response = await msalInstance.acquireTokenPopup({
      scopes: ['User.Read', 'Files.ReadWrite.All'],
    });
    return response.accessToken;
  }
}

// Find the workbook file ID by searching OneDrive
async function getWorkbookItemId(token) {
  const searchUrl = `${GRAPH_BASE}/me/drive/root/search(q='${FILE_NAME}')`;
  const response = await fetch(searchUrl, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Failed to search for workbook: ${response.status}`);
  }

  const data = await response.json();
  const file = data.value?.find((item) => item.name === FILE_NAME);
  if (!file) {
    throw new Error(`Workbook "${FILE_NAME}" not found in your OneDrive`);
  }

  console.log('Found workbook:', file.name, 'ID:', file.id);
  return file.id;
}

function columnIndexToLetter(index) {
  let letter = '';
  let temp = index;
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

export async function fetchBlogs(msalInstance) {
  const token = await getAccessToken(msalInstance);
  const itemId = await getWorkbookItemId(token);
  const url = `${GRAPH_BASE}/me/drive/items/${itemId}/workbook/worksheets/${SHEET_NAME}/usedRange`;
  console.log('Fetching blogs from:', url);

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    console.error('Graph API error:', response.status, errBody);
    throw new Error(errBody?.error?.message || `Graph API error: ${response.status}`);
  }

  const data = await response.json();
  console.log('Got data, rows:', data.values?.length);
  return parseExcelData(data.values);
}

function parseExcelData(values) {
  if (!values || values.length < 2) return { blogs: [], columnMap: {} };

  const headers = values[0];
  const columnMap = {};
  headers.forEach((header, index) => {
    columnMap[header] = index;
  });

  console.log('Headers found:', headers);

  const blogs = values.slice(1).map((row, rowIndex) => ({
    rowIndex: rowIndex + 2,
    topic_title: row[columnMap['topic_title']] || '',
    idea_title: row[columnMap['idea_title']] || '',
    Full_Blog: row[columnMap['Full_Blog']] || '',
    status: row[columnMap['status']] || '',
  }));

  return { blogs, columnMap };
}

export async function updateModelSelection(msalInstance, sheetName, cellAddress, modelValue) {
  const token = await getAccessToken(msalInstance);
  const itemId = await getWorkbookItemId(token);
  const encodedSheet = encodeURIComponent(sheetName);
  const url = `${GRAPH_BASE}/me/drive/items/${itemId}/workbook/worksheets/${encodedSheet}/range(address='${cellAddress}')`;

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: [[modelValue]] }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to update model: ${response.status}`);
  }

  return await response.json();
}

export async function updateBlogContent(msalInstance, rowNumber, contentColumnIndex, newContent) {
  const token = await getAccessToken(msalInstance);
  const itemId = await getWorkbookItemId(token);
  const columnLetter = columnIndexToLetter(contentColumnIndex);
  const cellAddress = `${columnLetter}${rowNumber}`;
  const url = `${GRAPH_BASE}/me/drive/items/${itemId}/workbook/worksheets/${SHEET_NAME}/range(address='${cellAddress}')`;

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: [[newContent]] }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to update content: ${response.status}`);
  }

  return await response.json();
}

export async function updateBlogStatus(msalInstance, rowNumber, statusColumnIndex, newStatus) {
  const token = await getAccessToken(msalInstance);
  const itemId = await getWorkbookItemId(token);
  const columnLetter = columnIndexToLetter(statusColumnIndex);
  const cellAddress = `${columnLetter}${rowNumber}`;
  const url = `${GRAPH_BASE}/me/drive/items/${itemId}/workbook/worksheets/${SHEET_NAME}/range(address='${cellAddress}')`;
  console.log('Updating cell:', cellAddress, 'to:', newStatus, 'URL:', url);

  const response = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ values: [[newStatus]] }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw new Error(errBody?.error?.message || `Failed to update status: ${response.status}`);
  }

  return await response.json();
}
