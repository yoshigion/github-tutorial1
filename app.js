const STORAGE_KEY = 'taskmanager:v1'
const THEME_KEY = 'taskmanager:theme'

const refs = {
  form: document.getElementById('task-form'),
  input: document.getElementById('task-input'),
  list: document.getElementById('tasks'),
  template: document.getElementById('task-template'),
  count: document.getElementById('count'),
  filters: document.getElementById('filters')
}

refs.themeToggle = document.getElementById('theme-toggle')

let tasks = []
let filter = 'all' // all | pending | completed

function loadTasks(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY)
    tasks = raw ? JSON.parse(raw) : []
  }catch(e) {
    console.warn('Failed to parse tasks from localStorage, resetting.', e)
    localStorage.removeItem(STORAGE_KEY)
    tasks = []
  }
}

function saveTasks(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
}

function renderTasks(){
  refs.list.innerHTML = ''
  const visible = tasks.filter(t => {
    if(filter === 'all') return true
    if(filter === 'pending') return !t.completed
    if(filter === 'completed') return t.completed
  })
  visible.forEach(task => {
    const node = createTaskNode(task)
    refs.list.appendChild(node)
  })
  refs.count.textContent = `表示 ${visible.length} / 合計 ${tasks.length} 件`
}

function createTaskNode(task){
  const tpl = refs.template.content.cloneNode(true)
  const li = tpl.querySelector('li')
  li.dataset.id = task.id
  const text = li.querySelector('.task-text')
  text.textContent = task.text
  const toggle = li.querySelector('.toggle')
  const del = li.querySelector('.delete')
  if(task.completed){
    li.classList.add('completed')
    toggle.setAttribute('aria-pressed','true')
    toggle.title = '未完了にする'
  } else {
    li.classList.remove('completed')
    toggle.setAttribute('aria-pressed','false')
    toggle.title = '完了にする'
  }
  toggle.addEventListener('click', ()=> toggleTask(task.id))
  del.addEventListener('click', ()=> deleteTask(task.id))
  return li
}

function addTask(text){
  const id = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2,9)}`
  const task = { id, text: text.trim(), completed: false }
  tasks.unshift(task)
  saveTasks()
  renderTasks()
  refs.input.value = ''
  refs.input.focus()
}

function toggleTask(id){
  const t = tasks.find(x=>x.id===id)
  if(!t) return
  t.completed = !t.completed
  saveTasks()
  renderTasks()
}

function deleteTask(id){
  const idx = tasks.findIndex(x => x.id === id)
  let nextId = null
  if(idx !== -1){
    if(idx < tasks.length - 1) nextId = tasks[idx + 1].id
    else if(idx > 0) nextId = tasks[idx - 1].id
  }
  tasks = tasks.filter(x => x.id !== id)
  saveTasks()
  renderTasks()
  // focus management
  if(nextId){
    const sel = refs.list.querySelector(`li[data-id="${nextId}"] .toggle`)
    if(sel){ sel.focus(); return }
  }
  const firstToggle = refs.list.querySelector('.toggle')
  if(firstToggle){ firstToggle.focus(); return }
  refs.input.focus()
}

refs.form.addEventListener('submit', e=>{
  e.preventDefault()
  const raw = refs.input.value
  const v = raw ? raw.trim() : ''
  refs.input.value = v
  if(!v){
    refs.input.setCustomValidity('タスクを入力してください')
    refs.input.reportValidity()
    refs.input.focus()
    return
  }
  refs.input.setCustomValidity('')
  addTask(v)
})

// clear custom validity as user types
refs.input.addEventListener('input', ()=>{
  if(refs.input.validity && refs.input.validity.customError){
    refs.input.setCustomValidity('')
  }
})

// Init
loadTasks()
renderTasks()

// Theme init
function applyTheme(theme){
  if(theme === 'light'){
    document.body.classList.add('light-theme')
    if(refs.themeToggle){
      refs.themeToggle.setAttribute('aria-pressed','false')
      refs.themeToggle.textContent = '☀️'
      refs.themeToggle.title = 'ライトモード'
    }
  } else {
    document.body.classList.remove('light-theme')
    if(refs.themeToggle){
      refs.themeToggle.setAttribute('aria-pressed','true')
      refs.themeToggle.textContent = '🌙'
      refs.themeToggle.title = 'ダークモード'
    }
  }
}

function toggleTheme(){
  const current = localStorage.getItem(THEME_KEY) || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
  const next = current === 'light' ? 'dark' : 'light'
  localStorage.setItem(THEME_KEY, next)
  applyTheme(next)
}

function initTheme(){
  const saved = localStorage.getItem(THEME_KEY)
  const initial = saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
  applyTheme(initial)
}

if(refs.themeToggle){
  refs.themeToggle.addEventListener('click', toggleTheme)
}

initTheme()

// Filter buttons
if(refs.filters){
  refs.filters.addEventListener('click', e=>{
    const btn = e.target.closest('.filter-btn')
    if(!btn) return
    const f = btn.dataset.filter
    setFilter(f)
  })
}

function setFilter(f){
  filter = f
  const btns = refs.filters ? refs.filters.querySelectorAll('.filter-btn') : []
  btns.forEach(b=> b.setAttribute('aria-pressed', b.dataset.filter === f ? 'true' : 'false'))
  renderTasks()
}

setFilter(filter)
