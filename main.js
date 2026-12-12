"use strict";
// Boot + Login JS
(function(){
  const bootLog = document.getElementById('boot-log');
  const loginPanel = document.getElementById('login-panel');
  const loginInput = document.getElementById('login-input');
  const loginStatus = document.getElementById('login-status');
  const appRoot = document.getElementById('app-root');
  const bootScreen = document.getElementById('boot-screen');

  const BOOT_LINES = [
    "POST: CPU.. OK",
    "POST: MEM.. OK",
    "POST: GPU.. OK",
    "Mounting virtual FS...",
    "Loading kernel modules: [init] [term] [ui] ...",
    "Network: offline (local-only SPA)",
    "Security: sandbox ok",
    "User agent: " + navigator.userAgent.split(' ')[0],
    "Welcome to TOSX — terminal SPA by andrfp.co"
  ];

  function playBootSequence(lines, opts = {}) {
    const delay = opts.delay || 120;
    let i = 0;
    function next() {
      if(i >= lines.length){ finishBoot(); return; }
      bootLog.textContent += "\n" + lines[i++];
      if (bootLog.parentElement) bootLog.parentElement.scrollTop = bootLog.parentElement.scrollHeight;
      setTimeout(next, delay + Math.random()*delay);
    }
    setTimeout(next, 250);
  }

  function finishBoot(){
    bootScreen.setAttribute('data-state','login');
    loginPanel.setAttribute('aria-hidden','false');
    setTimeout(()=> loginInput.focus(), 50);
    bootLog.textContent += "\n\n-- login required --";
  }

  const VALID_USERNAME = "andrfp.co";
  let failureCount = 0;

  function handleLoginAttempt(rawName){
    const name = (rawName || '').trim();
    if(!name){ loginStatus.textContent="Please enter a username."; return; }
    if(name === VALID_USERNAME){
      loginStatus.textContent="Access granted. Booting terminal...";
      setTimeout(() => {
        revealApp(name);
        window.dispatchEvent(new CustomEvent('tosx:loginSuccess',{detail:{username:name}}));
      },700);
    } else {
      failureCount++;
      loginStatus.textContent="Access denied. Invalid username.";
      bootLog.textContent += "\n[auth] failed login attempt: " + name;
      if(failureCount >= 3){
        bootLog.textContent += "\n[hint] username looks like a domain: try 'andrfp.co'";
        window.dispatchEvent(new CustomEvent('tosx:loginFailure',{detail:{attempt:failureCount,last:name}}));
      }
    }
  }

  function revealApp(username){
    bootScreen.style.display = 'none';
    appRoot.hidden = false;
    appRoot.removeAttribute('aria-hidden');
    const th = document.getElementById('terminal-history');
    th.textContent = `Welcome ${username}. Type 'help' to begin.\n`;
    document.getElementById('terminal-input').focus();
  }

  loginInput.addEventListener('keydown', ev => {
    if(ev.key==='Enter'){
      handleLoginAttempt(loginInput.value);
      loginInput.value='';
    }
  });

  loginInput.addEventListener('paste', ev => {
    setTimeout(()=>{
      const val = loginInput.value.trim();
      if(val && val === VALID_USERNAME){
        handleLoginAttempt(val);
        loginInput.value='';
      }
    },80);
  });

  playBootSequence(BOOT_LINES,{delay:100});
})();
// Terminal Engine
(function(){
  const input = document.getElementById('terminal-input');
  const history = document.getElementById('terminal-history');
  const PROMPT = "andrfp:~$";

  const COMMANDS = Object.assign(Object.create(null), {
    help: {
      desc: "List available commands",
      action: () => {
        return Object.keys(COMMANDS)
          .map(c=>`${c} - ${COMMANDS[c].desc}`).join('\n');
      }
    },
    about: {
      desc: "About this SPA terminal",
      action: () => "TOSX Terminal SPA by andrfp.co — clean professional + hacker hybrid OS."
    },
    projects: { desc: "List projects or use projects open <number>" },
    notes: {
      desc: "Local notes app (saved in localStorage)",
      action: () => {
        let notes = JSON.parse(localStorage.getItem('tosx_notes')||'[]');
        if(!notes.length) return "[notes] no notes yet";
        return notes.map((n,i)=>`${i+1}: ${n}`).join('\n');
      }
    },
    clear: {
      desc: "Clear terminal screen",
      action: () => {
        historyBuffer.length = 0;
        history.textContent='';
        return '';
      }
    },
    docs: {
      desc: "Open TOSX documentation (sample)",
      action: () => "Docs: https://github.com/andrefp-co/tosx/blob/main/README.md"
    }
  });

  const historyBuffer = [];
  const commands = [];
  let cursor = 0;

  function appendHistory(text){
    if(!text) return;
    historyBuffer.push(text);
    history.textContent = historyBuffer.join('\n');
    history.scrollTop = history.scrollHeight;
  }

  async function executeCommand(cmd){
    cmd = (cmd||'').trim();
    if(!cmd) return;
    commands.push(cmd);
    cursor = commands.length;
    appendHistory(PROMPT+" "+cmd);

    const [base, ...args] = cmd.split(' ');
    if(COMMANDS[base]){
      const result = await COMMANDS[base].action(args);
      if(result) appendHistory(result);
    } else {
      appendHistory(`[error] command not found: ${base}`);
    }
  }

  // Autocomplete: tab key
  input.addEventListener('keydown', e => {
    if(e.key === 'Enter'){
      executeCommand(input.value);
      input.value='';
    } else if(e.key === 'ArrowUp' || e.key === 'ArrowDown'){
      e.preventDefault();
      cursor = Math.max(0, Math.min(commands.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)));
      input.value = commands[cursor] || '';
    } else if(e.key === 'Tab'){
      e.preventDefault();
      const val = input.value.trim();
      const matches = Object.keys(COMMANDS).filter(c=>c.startsWith(val));
      if(matches.length===1){
        input.value = matches[0]+' ';
      } else if(matches.length>1){
        appendHistory(matches.join('    '));
      }
    }
  });

  // Initialize
  window.addEventListener('tosx:loginSuccess',()=> {
    appendHistory("Type 'help' to see commands.");
  });
(function(){
  const LOCAL_STORAGE_KEY = 'tosx_notes';

  function getNotes(){
    return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || '[]');
  }

  function saveNotes(notes){
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(notes));
  }

  // Extend COMMANDS.notes to accept subcommands
  const NOTES_COMMAND = COMMANDS.notes;
  const originalAction = NOTES_COMMAND.action;

  NOTES_COMMAND.action = async (args=[]) => {
    const notes = getNotes();
    if(args.length===0){
      // no args, default list behavior
      return originalAction();
    }

    const subcmd = args[0].toLowerCase();
    switch(subcmd){
      case 'add':
        const note = args.slice(1).join(' ');
        if(!note) return "[notes] usage: notes add <text>";
        notes.push(note);
        saveNotes(notes);
        return `[notes] added note #${notes.length}`;
      case 'del':
      case 'delete':
        const index = parseInt(args[1]);
        if(isNaN(index) || index < 1 || index > notes.length)
          return "[notes] invalid index";
        const removed = notes.splice(index-1,1);
        saveNotes(notes);
        return `[notes] deleted note #${index}: ${removed}`;
      case 'edit':
        const idx = parseInt(args[1]);
        if(isNaN(idx) || idx < 1 || idx > notes.length) return "[notes] invalid index";
        const newText = args.slice(2).join(' ');
        if(!newText) return "[notes] usage: notes edit <index> <text>";
        notes[idx-1] = newText;
        saveNotes(notes);
        return `[notes] edited note #${idx}`;
      case 'clear':
        saveNotes([]);
        return "[notes] all notes cleared";
      default:
        return "[notes] unknown subcommand. Use: add|del|edit|clear";
    }
  };
})();
// Projects App Integration
(function(){
  const PROJECTS_COMMAND = COMMANDS.projects;
  const PROJECTS_URL = 'projects.json';




  PROJECTS_COMMAND.action = async (args=[]) => {
    let projects = [];
    try {
      const res = await fetch(PROJECTS_URL);
      projects = await res.json();
    } catch(e){
      return "[projects] failed to load projects.json";
    }

    if(args.length === 0){
      // default list view
      if(!projects.length) return "[projects] no projects yet";
      return projects.map((p,i)=>`${i+1}: ${p.name}`).join('\n') + "\nUse 'projects open <number>' to view details";
    }

    const subcmd = args[0].toLowerCase();
    if(subcmd === 'open'){
      const index = parseInt(args[1]);
      if(isNaN(index) || index < 1 || index > projects.length)
        return "[projects] invalid project number";
      const p = projects[index-1];
      return `--- Project #${index} ---\nName: ${p.name}\nDescription: ${p.description}\nLink: ${p.link||'N/A'}`;
    } else {
      return "[projects] unknown subcommand. Use: open <number>";
    }
  };
})();
// Interactive Commands & Easter Eggs
(function(){
  // Extend 'about' command with hidden easter egg
  const aboutCmd = COMMANDS.about;
  const originalAbout = aboutCmd.action;

  aboutCmd.action = async function(args=[]){
    if(args[0] && args[0].toLowerCase() === 'secret'){
      return "👾 You found the hidden TOSX easter egg! Keep exploring and hacking.";
    }
    return await originalAbout(args);
  };

  // Extend 'projects' with 'random' subcommand
  const projectsCmd = COMMANDS.projects;
  const originalProjects = projectsCmd.action;

  projectsCmd.action = async function(args=[]){
    if(args[0] && args[0].toLowerCase() === 'random'){
      try {
        const res = await fetch('projects.json');
        const projects = await res.json();
        if(!projects.length) return "[projects] no projects yet";
        const rand = projects[Math.floor(Math.random()*projects.length)];
        return `Random Project → ${rand.name}: ${rand.description}`;
      } catch(e){
        return "[projects] failed to load";
      }
    }
    return await originalProjects(args);
  };

  // Extend 'clear' with optional reset
  const clearCmd = COMMANDS.clear;
  const originalClear = clearCmd.action;

  clearCmd.action = async function(args=[]){
    if(args[0] && args[0].toLowerCase() === 'reset'){
      historyBuffer.length = 0;
      localStorage.removeItem("tosx_notes");
      history.textContent = "";
      return "[terminal] notes and terminal cleared.";
    }
    return await originalClear(args);
  };

})();
  const prompt = document.getElementById('terminal-prompt');
  input.addEventListener('focus', () => {
    prompt.classList.add('prompt-active');
  });
  input.addEventListener('blur', () => {
    prompt.classList.remove('prompt-active');
  });

  // Optional: subtle hover effects on terminal window
  const termWindow = document.getElementById('terminal-window');
  termWindow.addEventListener('mouseenter', () => {
    termWindow.dataset.hover = "true";
  });
  termWindow.addEventListener('mouseleave', () => {
    termWindow.dataset.hover = "false";
  });

})();