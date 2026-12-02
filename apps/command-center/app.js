const $ = id => document.getElementById(id);
const cards = [];
const repository = 'https://github.com/Kawhooped/voidd-hub';
let catalogLoaded = false;

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function link(text, url) {
  const node = element('a', text);
  node.href = url;
  return node;
}

function publicUrl(value) {
  try {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {
    return null;
  }
  return null;
}

function projectDetails(project, url) {
  const details = element('details', '');
  const prefix = '/voidd-hub/';
  const inferredPath = url?.origin === 'https://kawhooped.github.io' && url.pathname.startsWith(prefix)
    ? url.pathname.slice(prefix.length) || '/'
    : '';
  const path = project.sourcePath || inferredPath;
  const capabilities = project.capabilities?.join(', ') || project.description || 'Unspecified';
  details.append(
    element('summary', 'Project details'),
    element('p', 'Source path' + (!project.sourcePath && inferredPath ? ' (inferred from URL)' : '') + ' — ' + (path || 'Unspecified')),
    element('p', 'Known capabilities (catalog) — ' + capabilities)
  );
  if (path) {
    const sourcePath = path.split('/').filter(Boolean).map(encodeURIComponent).join('/');
    details.append(link('Inspect hub source', repository + '/tree/dd-main/' + sourcePath));
  }
  return details;
}

async function checkUrl(url) {
  const signal = AbortSignal.timeout(8000);
  try {
    const response = await fetch(url, {
      cache: 'no-store',
      credentials: 'omit',
      mode: 'cors',
      signal
    });
    // The status and final URL are enough evidence. Stop reading the body.
    response.body?.cancel().catch(() => {});
    const redirected = response.redirected ? ' · redirected to ' + response.url : '';
    return {
      status: response.ok ? 'Reachable' : 'Failed',
      evidence: 'HTTP ' + response.status + redirected
    };
  } catch {
    return {
      status: 'Unknown',
      evidence: signal.aborted ? 'Timed out' : 'No readable response (browser policy or network error)'
    };
  }
}

function createCard(project) {
  const node = element('article', '', 'card');
  const url = publicUrl(project.url);
  const tags = project.tags || [];
  const type = project.type || 'project';
  const pills = element('div', '', 'pills');
  for (const tag of tags) pills.append(element('span', tag, 'pill'));

  const result = element('p', url ? 'Unchecked' : 'Unknown · no valid HTTP(S) URL', 'check-result');
  result.setAttribute('role', 'status');
  const card = {
    node,
    type,
    status: url ? 'Unchecked' : 'Unknown',
    searchText: [project.id, project.title, type, project.description, project.url, ...tags].join(' ').toLowerCase()
  };
  node.append(
    element('div', type, 'tag'),
    element('h3', project.title || project.id),
    element('p', project.description || ''),
    pills,
    url ? link(url.href, url.href) : element('p', project.url || 'No deployment URL'),
    projectDetails(project, url)
  );

  if (url) {
    const button = element('button', 'Check URL', 'button secondary');
    button.type = 'button';
    button.setAttribute('aria-label', 'Check URL for ' + (project.title || project.id));
    button.addEventListener('click', async () => {
      if (card.status === 'Checking') return;
      card.status = 'Checking';
      button.setAttribute('aria-disabled', 'true');
      result.textContent = 'Checking…';
      renderFilters();

      const check = await checkUrl(url.href);
      card.status = check.status;
      button.removeAttribute('aria-disabled');
      const timestamp = new Date().toISOString();
      const time = element('time', timestamp.replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC'));
      time.dateTime = timestamp;
      result.replaceChildren(check.status + ' · ' + check.evidence + ' · Checked ', time);
      renderFilters();
    });
    const actions = element('div', '', 'actions');
    actions.append(button);
    node.append(actions);
  }

  node.append(result);
  return card;
}

function renderFilters() {
  if (!catalogLoaded) return;
  const query = $('search').value.trim().toLowerCase();
  const type = $('type').value;
  const status = $('status').value;
  let visible = 0;
  for (const card of cards) {
    card.node.hidden = !card.searchText.includes(query) ||
      (type !== '' && type !== card.type) ||
      (status !== '' && status !== card.status);
    if (!card.node.hidden) visible++;
  }
  $('count').textContent = visible + ' of ' + cards.length + ' projects';
  $('catalog-message').hidden = visible !== 0;
  $('catalog-message').textContent = cards.length ? 'No projects match these filters.' : 'The catalog is empty.';
}

async function loadJson(path) {
  const response = await fetch(path, { cache: 'no-store' });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

async function loadCatalog() {
  try {
    const { projects } = await loadJson('../../api/feed.json');
    if (!Array.isArray(projects)) throw new Error('Invalid projects list');
    cards.push(...projects.map(createCard));
    for (const type of [...new Set(cards.map(card => card.type))].sort()) {
      $('type').append(new Option(type, type));
    }
    $('projects').append(...cards.map(card => card.node));
    $('total').textContent = cards.length;
    for (const type of ['tool', 'experiment', 'game']) {
      $(type + 's').textContent = cards.filter(card => card.type === type).length;
    }
    catalogLoaded = true;
    renderFilters();
  } catch (error) {
    $('count').textContent = 'Registry unavailable';
    $('catalog-message').hidden = false;
    $('catalog-message').textContent = 'Could not load api/feed.json. ' + error.message;
  }
}

async function loadTasks() {
  try {
    const board = await loadJson('../../api/tasks.json');
    if (board.version !== 1 || !Array.isArray(board.tasks)) throw new Error('Unsupported task board');
    const columns = [
      ['todo', 'To do'],
      ['in-progress', 'In progress'],
      ['done', 'Done']
    ].map(([status, title]) => {
      const column = element('div', '', 'card');
      const list = element('ul', '');
      for (const task of board.tasks.filter(task => task.status === status)) {
        const item = element('li', task.title);
        if (task.projectId) item.append(element('p', 'Project: ' + task.projectId));
        list.append(item);
      }
      column.append(element('h3', title), list.children.length ? list : element('p', 'No tasks'));
      return column;
    });
    $('tasks').replaceChildren(...columns);
  } catch (error) {
    $('tasks').textContent = 'Could not load api/tasks.json. ' + error.message;
  }
}

$('search').addEventListener('input', renderFilters);
$('type').addEventListener('change', renderFilters);
$('status').addEventListener('change', renderFilters);
loadCatalog();
loadTasks();
