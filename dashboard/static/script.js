/**
 * CrewAI Enterprise Dashboard
 * Enhanced JavaScript with premium interactions
 */

document.addEventListener('DOMContentLoaded', async () => {
    // ======================================
    // DOM Elements
    // ======================================
    const sidebar = document.getElementById('sidebar');
    const sidebarToggle = document.getElementById('sidebar-toggle');
    const nodesContainer = document.getElementById('nodes-container');
    const outputLog = document.getElementById('output-log');
    const runBtn = document.getElementById('run-crew');
    const saveBtn = document.getElementById('save-config');
    const addBtn = document.getElementById('add-agent');
    const statusIndicator = document.getElementById('execution-status');
    const clearBtn = document.getElementById('clear-log');
    const svg = document.getElementById('connectors-svg');
    const globalProcess = document.getElementById('global-process');
    const streamingIndicator = document.getElementById('streaming-indicator');
    const toastContainer = document.getElementById('toast-container');

    // Modal elements
    const modal = document.getElementById('edit-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');
    const closeBtn = document.getElementById('close-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const confirmBtn = document.getElementById('confirm-edit');
    const modalOverlay = modal.querySelector('.modal-overlay');

    // Panel tabs
    const panelTabs = document.querySelectorAll('.panel-tab');
    const tabContents = document.querySelectorAll('.tab-content');

    // Log filters
    const filterBtns = document.querySelectorAll('.filter-btn');

    // Metrics elements
    const metricAgents = document.getElementById('metric-agents');
    const metricTasks = document.getElementById('metric-tasks');
    const metricSuccess = document.getElementById('metric-success');
    const metricTime = document.getElementById('metric-time');

    // State
    let currentConfig = null;
    let availableTools = [];
    let availableModels = [];
    let editingIndex = null;
    let executionStartTime = null;
    let tasksCompleted = 0;
    let successfulTasks = 0;
    let totalExecutions = 0;

    // Node icons mapping with gradient classes
    const nodeIcons = {
        data_reader: { icon: '🔍', class: 'data-reader' },
        data_filter: { icon: '⚖️', class: 'data-filter' },
        reporter: { icon: '📄', class: 'reporter' },
        default: { icon: '🤖', class: '' }
    };

    // ======================================
    // Initialization
    // ======================================
    async function initialLoad() {
        try {
            showLoading();

            const [cfgRes, toolsRes, modelsRes] = await Promise.all([
                fetch('/config'),
                fetch('/tools'),
                fetch('/models')
            ]);

            currentConfig = await cfgRes.json();
            availableTools = await toolsRes.json();
            availableModels = await modelsRes.json();

            if (currentConfig.process) {
                globalProcess.value = currentConfig.process;
            }

            updateMetrics();
            renderFlow();

            hideLoading();
            showToast('success', 'Dashboard loaded successfully');
        } catch (err) {
            hideLoading();
            addLog('error', 'Failed to load system state.');
            showToast('error', 'Failed to connect to server');
        }
    }

    // ======================================
    // Sidebar Toggle
    // ======================================
    sidebarToggle.addEventListener('click', () => {
        sidebar.classList.toggle('collapsed');

        // Save preference
        localStorage.setItem('sidebarCollapsed', sidebar.classList.contains('collapsed'));

        // Redraw connectors after transition
        setTimeout(drawConnectors, 350);
    });

    // Restore sidebar state
    if (localStorage.getItem('sidebarCollapsed') === 'true') {
        sidebar.classList.add('collapsed');
    }

    // ======================================
    // Panel Tabs
    // ======================================
    panelTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetTab = tab.dataset.tab;

            // Update active tab
            panelTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            // Show target content
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `tab-${targetTab}`) {
                    content.classList.add('active');
                }
            });
        });
    });

    // ======================================
    // Log Filters
    // ======================================
    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;

            // Update active filter
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Filter logs
            const logs = outputLog.querySelectorAll('.log-entry');
            logs.forEach(log => {
                if (filter === 'all') {
                    log.style.display = 'block';
                } else if (log.classList.contains(filter)) {
                    log.style.display = 'block';
                } else {
                    log.style.display = 'none';
                }
            });
        });
    });

    // ======================================
    // Render Workflow Nodes
    // ======================================
    function renderFlow() {
        nodesContainer.innerHTML = '';

        currentConfig.agents.forEach((agent, i) => {
            const task = currentConfig.tasks.find(t => t.agent_id === agent.id);
            if (!task) return;

            const iconData = nodeIcons[agent.id] || nodeIcons.default;
            const node = document.createElement('div');
            node.className = 'node';
            node.id = `node-${i}`;
            node.dataset.agentId = agent.id;

            node.innerHTML = `
                <div class="node-delete" onclick="deleteNode(event, ${i})">×</div>
                <div class="node-header">
                    <div class="node-icon ${iconData.class}">${iconData.icon}</div>
                    <div class="node-info">
                        <h4>${escapeHtml(agent.role)}</h4>
                        <p>${escapeHtml(agent.goal)}</p>
                    </div>
                    <div class="node-status idle" id="status-${i}"></div>
                </div>
                <div class="node-task">
                    <div class="node-task-label">Task</div>
                    <div class="node-task-text">${escapeHtml(truncate(task.description, 80))}</div>
                </div>
                <div class="node-footer">
                    <span class="node-model">${escapeHtml(agent.llm || 'Default')}</span>
                    <div class="node-progress">
                        <div class="node-progress-fill" id="progress-${i}"></div>
                    </div>
                </div>
            `;

            node.addEventListener('click', (e) => {
                if (!e.target.classList.contains('node-delete')) {
                    openEditModal(i);
                }
            });

            nodesContainer.appendChild(node);
        });

        updateMetrics();
        requestAnimationFrame(drawConnectors);
    }

    // ======================================
    // Draw Connector Lines
    // ======================================
    function drawConnectors() {
        svg.innerHTML = '';
        const nodes = document.querySelectorAll('.node');
        if (nodes.length < 2) return;

        const canvasRect = nodesContainer.getBoundingClientRect();
        const svgRect = svg.getBoundingClientRect();

        for (let i = 0; i < nodes.length - 1; i++) {
            const start = nodes[i].getBoundingClientRect();
            const end = nodes[i + 1].getBoundingClientRect();

            const x1 = start.right - svgRect.left;
            const y1 = (start.top + start.bottom) / 2 - svgRect.top;
            const x2 = end.left - svgRect.left;
            const y2 = (end.top + end.bottom) / 2 - svgRect.top;

            // Create curved path
            const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            const cp1x = x1 + (x2 - x1) * 0.4;
            const cp2x = x1 + (x2 - x1) * 0.6;
            const d = `M ${x1} ${y1} C ${cp1x} ${y1}, ${cp2x} ${y2}, ${x2} ${y2}`;

            path.setAttribute('d', d);
            path.setAttribute('class', 'connector-line');
            svg.appendChild(path);

            // Add animated dot
            const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            circle.setAttribute('r', '4');
            circle.setAttribute('fill', '#667eea');
            circle.innerHTML = `
                <animateMotion dur="2s" repeatCount="indefinite" path="${d}"/>
            `;
            svg.appendChild(circle);
        }
    }

    // ======================================
    // Node Management
    // ======================================
    window.deleteNode = (e, index) => {
        e.stopPropagation();
        const agent = currentConfig.agents[index];
        currentConfig.agents.splice(index, 1);
        currentConfig.tasks = currentConfig.tasks.filter(t => t.agent_id !== agent.id);
        renderFlow();
        showToast('info', 'Agent removed from workflow');
    };

    addBtn.addEventListener('click', () => {
        const id = `agent_${Date.now()}`;
        currentConfig.agents.push({
            id: id,
            role: "New Specialist",
            goal: "Execute specialized analysis",
            backstory: "A highly trained enterprise agent.",
            tools: [],
            llm: availableModels[0] || 'ollama/llama3.2:1b'
        });
        currentConfig.tasks.push({
            id: `task_${Date.now()}`,
            agent_id: id,
            description: "Analyze the previous context and provide insights.",
            expected_output: "A detailed professional summary."
        });
        renderFlow();
        showToast('success', 'New agent added to workflow');
    });

    // ======================================
    // Modal Management
    // ======================================
    function openEditModal(index) {
        editingIndex = index;
        const agent = currentConfig.agents[index];
        const task = currentConfig.tasks.find(t => t.agent_id === agent.id);

        modalTitle.textContent = `Configure ${agent.role}`;

        const toolsHtml = availableTools.map(tool => `
            <label class="tool-item">
                <input type="checkbox" value="${tool.id}" ${agent.tools && agent.tools.includes(tool.id) ? 'checked' : ''}>
                <span>${escapeHtml(tool.name)}</span>
            </label>
        `).join('');

        const modelsHtml = availableModels.map(model => `
            <option value="${model}" ${agent.llm === model ? 'selected' : ''}>${model}</option>
        `).join('');

        modalBody.innerHTML = `
            <div class="input-group">
                <label>Agent Role</label>
                <input type="text" id="edit-role" value="${escapeHtml(agent.role)}" placeholder="e.g., Data Analyst">
            </div>
            <div class="input-group">
                <label>Goal</label>
                <input type="text" id="edit-goal" value="${escapeHtml(agent.goal)}" placeholder="What should this agent accomplish?">
            </div>
            <div class="input-group">
                <label>Model Configuration</label>
                <select id="edit-llm">${modelsHtml}</select>
            </div>
            <div class="input-group">
                <label>Active Tools</label>
                <div class="tool-grid" id="edit-tools">${toolsHtml}</div>
            </div>
            <div class="input-group">
                <label>Task Description</label>
                <textarea id="edit-desc" placeholder="Describe the task for this agent...">${escapeHtml(task.description)}</textarea>
            </div>
            <div class="input-group">
                <label>Expected Output</label>
                <textarea id="edit-output" placeholder="What output is expected?">${escapeHtml(task.expected_output || '')}</textarea>
            </div>
        `;

        modal.classList.add('active');
    }

    function closeModal() {
        modal.classList.remove('active');
        editingIndex = null;
    }

    confirmBtn.addEventListener('click', () => {
        const agent = currentConfig.agents[editingIndex];
        const task = currentConfig.tasks.find(t => t.agent_id === agent.id);

        agent.role = document.getElementById('edit-role').value;
        agent.goal = document.getElementById('edit-goal').value;
        agent.llm = document.getElementById('edit-llm').value;
        task.description = document.getElementById('edit-desc').value;
        task.expected_output = document.getElementById('edit-output').value;

        const toolChecks = document.querySelectorAll('#edit-tools input:checked');
        agent.tools = Array.from(toolChecks).map(cb => cb.value);

        closeModal();
        renderFlow();
        showToast('success', 'Agent configuration updated');
    });

    closeBtn.addEventListener('click', closeModal);
    closeModalBtn.addEventListener('click', closeModal);
    modalOverlay.addEventListener('click', closeModal);

    // Close modal on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('active')) {
            closeModal();
        }
    });

    // ======================================
    // Process Selection
    // ======================================
    globalProcess.addEventListener('change', () => {
        currentConfig.process = globalProcess.value;
    });

    // ======================================
    // Save Configuration
    // ======================================
    saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `
            <svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
            </svg>
            Saving...
        `;

        try {
            const res = await fetch('/config', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(currentConfig)
            });

            if (res.ok) {
                addLog('system', 'Enterprise configuration synced with server.');
                showToast('success', 'Configuration saved successfully');
            } else {
                throw new Error('Save failed');
            }
        } catch (err) {
            addLog('error', 'Failed to save configuration');
            showToast('error', 'Failed to save configuration');
        } finally {
            saveBtn.disabled = false;
            saveBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                    <polyline points="17 21 17 13 7 13 7 21"/>
                    <polyline points="7 3 7 8 15 8"/>
                </svg>
                Save Config
            `;
        }
    });

    // ======================================
    // Run Workflow
    // ======================================
    runBtn.addEventListener('click', async () => {
        runBtn.disabled = true;
        executionStartTime = Date.now();

        // Update UI for running state
        setStatus('running', 'Orchestrating...');
        streamingIndicator.classList.add('active');
        runBtn.innerHTML = `
            <svg class="spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/>
            </svg>
            Running...
        `;

        // Set all nodes to running state sequentially
        const nodes = document.querySelectorAll('.node');
        nodes.forEach((node, i) => {
            setTimeout(() => {
                updateNodeStatus(i, 'running');
                updateNodeProgress(i, 50);
            }, i * 500);
        });

        addLog('system', 'Initiating Enterprise Crew execution...');

        try {
            const res = await fetch('/run', { method: 'POST' });
            const data = await res.json();

            const executionTime = ((Date.now() - executionStartTime) / 1000).toFixed(1);

            if (data.status === 'success') {
                // Mark all nodes as complete
                nodes.forEach((node, i) => {
                    updateNodeStatus(i, 'complete');
                    updateNodeProgress(i, 100);
                });

                addLog('crewai', data.output);
                setStatus('ready', 'Completed');

                tasksCompleted += currentConfig.tasks.length;
                successfulTasks += currentConfig.tasks.length;
                totalExecutions++;
                updateMetrics(executionTime);

                showToast('success', `Workflow completed in ${executionTime}s`);
            } else {
                // Mark last node as error
                if (nodes.length > 0) {
                    updateNodeStatus(nodes.length - 1, 'error');
                }

                addLog('error', data.detail || 'Execution failed');
                setStatus('error', 'Failed');

                totalExecutions++;
                updateMetrics(executionTime);

                showToast('error', 'Workflow execution failed');
            }
        } catch (err) {
            // Mark last node as error
            const nodes = document.querySelectorAll('.node');
            if (nodes.length > 0) {
                updateNodeStatus(nodes.length - 1, 'error');
            }

            addLog('error', 'Execution failed. Check LLM availability.');
            setStatus('error', 'Error');

            totalExecutions++;
            updateMetrics();

            showToast('error', 'Connection to LLM failed');
        } finally {
            runBtn.disabled = false;
            streamingIndicator.classList.remove('active');
            runBtn.innerHTML = `
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
                Run Flow
            `;
        }
    });

    // ======================================
    // Node Status Management
    // ======================================
    function updateNodeStatus(index, status) {
        const node = document.getElementById(`node-${index}`);
        const statusIndicator = document.getElementById(`status-${index}`);

        if (node) {
            node.classList.remove('running', 'complete', 'error');
            if (status !== 'idle') {
                node.classList.add(status);
            }
        }

        if (statusIndicator) {
            statusIndicator.classList.remove('idle', 'running', 'complete', 'error');
            statusIndicator.classList.add(status);
        }
    }

    function updateNodeProgress(index, percent) {
        const progressFill = document.getElementById(`progress-${index}`);
        if (progressFill) {
            progressFill.style.width = `${percent}%`;
        }
    }

    // ======================================
    // Status Indicator
    // ======================================
    function setStatus(state, text) {
        statusIndicator.className = 'status-indicator';
        if (state !== 'ready') {
            statusIndicator.classList.add(state);
        }
        statusIndicator.querySelector('.status-text').textContent = text;
    }

    // ======================================
    // Logging
    // ======================================
    function addLog(source, message) {
        const timestamp = new Date().toLocaleTimeString();
        const entry = document.createElement('div');
        entry.className = `log-entry ${source.toLowerCase()}`;
        entry.innerHTML = `
            <div class="log-header">
                <span class="log-source">${source.charAt(0).toUpperCase() + source.slice(1)}</span>
                <span class="log-time">${timestamp}</span>
            </div>
            <div class="log-message">${escapeHtml(message)}</div>
        `;
        outputLog.appendChild(entry);
        outputLog.scrollTop = outputLog.scrollHeight;

        // Apply current filter
        const activeFilter = document.querySelector('.filter-btn.active');
        if (activeFilter) {
            const filter = activeFilter.dataset.filter;
            if (filter !== 'all' && !entry.classList.contains(filter)) {
                entry.style.display = 'none';
            }
        }
    }

    clearBtn.addEventListener('click', () => {
        outputLog.innerHTML = '';
        addLog('system', 'Logs cleared.');
    });

    // ======================================
    // Metrics
    // ======================================
    function updateMetrics(execTime) {
        // Animate agent count
        animateValue(metricAgents, parseInt(metricAgents.textContent), currentConfig.agents.length, 500);

        // Animate tasks completed
        animateValue(metricTasks, parseInt(metricTasks.textContent), tasksCompleted, 500);

        // Calculate and display success rate
        const successRate = totalExecutions > 0
            ? Math.round((successfulTasks / (totalExecutions * currentConfig.tasks.length)) * 100)
            : 100;
        animateValue(metricSuccess, parseInt(metricSuccess.textContent), successRate, 500);

        // Update circular progress
        const progressFill = document.querySelector('.progress-fill');
        if (progressFill) {
            progressFill.style.strokeDasharray = `${successRate}, 100`;
        }

        // Update execution time
        if (execTime) {
            metricTime.textContent = execTime;
        }
    }

    function animateValue(element, start, end, duration) {
        const range = end - start;
        const startTime = performance.now();

        function update(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease out cubic
            const current = Math.round(start + range * easeProgress);
            element.textContent = current;

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    // ======================================
    // Toast Notifications
    // ======================================
    function showToast(type, message) {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;

        const icons = {
            success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
            error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
            info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
        };

        toast.innerHTML = `
            <span class="toast-icon">${icons[type]}</span>
            <span class="toast-message">${escapeHtml(message)}</span>
        `;

        toastContainer.appendChild(toast);

        // Auto remove after 4 seconds
        setTimeout(() => {
            toast.style.animation = 'toastIn 0.3s ease reverse';
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    }

    // ======================================
    // Loading State
    // ======================================
    function showLoading() {
        runBtn.disabled = true;
        saveBtn.disabled = true;
    }

    function hideLoading() {
        runBtn.disabled = false;
        saveBtn.disabled = false;
    }

    // ======================================
    // Utility Functions
    // ======================================
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text || '';
        return div.innerHTML;
    }

    function truncate(text, length) {
        if (!text) return '';
        return text.length > length ? text.substring(0, length) + '...' : text;
    }

    // ======================================
    // Window Events
    // ======================================
    window.addEventListener('resize', () => {
        requestAnimationFrame(drawConnectors);
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + K for search focus
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.querySelector('.search-input')?.focus();
        }

        // Ctrl/Cmd + S for save
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            saveBtn.click();
        }

        // Ctrl/Cmd + Enter to run
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            if (!runBtn.disabled) {
                runBtn.click();
            }
        }
    });

    // Add CSS for spinning animation
    const style = document.createElement('style');
    style.textContent = `
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }
        .spin {
            animation: spin 1s linear infinite;
        }
    `;
    document.head.appendChild(style);

    // ======================================
    // Initialize
    // ======================================
    initialLoad();
});
