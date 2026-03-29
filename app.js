lucide.createIcons();

// --- 1. CORE UTILS & TIME SYSTEM ---
const getShiftFromDate = (date) => {
    const hour = date.getHours();
    if (hour >= 8 && hour < 13) return 1;
    if (hour >= 13 && hour < 18) return 2;
    if (hour >= 18 && hour < 23) return 3;
    return 0; 
};
const getCurrentShift = () => getShiftFromDate(new Date());

const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
    }).format(new Date(dateString));
};

const getShiftWindow = (task) => {
    const created = new Date(task.createdAt);
    let startHour = 8; let endHour = 13;
    if (task.shift == 1) { startHour = 8; endHour = 13; }
    else if (task.shift == 2) { startHour = 13; endHour = 18; }
    else if (task.shift == 3) { startHour = 18; endHour = 23; }
    else return null;

    const start = new Date(created); start.setHours(startHour, 0, 0, 0);
    const end = new Date(created); end.setHours(endHour, 30, 0, 0);

    if (end.getTime() < created.getTime()) {
        start.setDate(start.getDate() + 1);
        end.setDate(end.getDate() + 1);
    }
    return { start, end };
};

// --- 2. API UTILS ---
const API_URL = 'http://localhost:8080/api';
let users = [];
let tasks = [];
let currentUser = JSON.parse(localStorage.getItem('currentUser')) || null;

const saveCurrentUser = () => localStorage.setItem('currentUser', JSON.stringify(currentUser));

const apiFetch = async (endpoint, options = {}) => {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`; // Đính kèm JWT vào mọi request

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: { ...headers, ...options.headers }
    });

    if (response.status === 401 || response.status === 403) {
        alert("Phiên đăng nhập hết hạn hoặc không có quyền. Vui lòng đăng nhập lại!");
        localStorage.removeItem('token');
        currentUser = null;
        saveCurrentUser();
        checkAuth();
        throw new Error('Unauthorized');
    }
    return response;
};

// --- 3. DOM ELEMENTS ---
// Auth Base
const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const tabLogin = document.getElementById('tab-login');
const tabRegister = document.getElementById('tab-register');
const formLogin = document.getElementById('form-login');
const formRegister = document.getElementById('form-register');
const loginErr = document.getElementById('login-error');
const regErr = document.getElementById('reg-error');
const regSuccess = document.getElementById('reg-success');

const currentUserNameEl = document.getElementById('current-user-name');
const currentUserRoleEl = document.getElementById('current-user-role');
const manageUsersBtn = document.getElementById('manage-users-btn');
const logoutBtn = document.getElementById('logout-btn');

const tableBody = document.getElementById('table-body');
const emptyState = document.getElementById('empty-state');
const searchInput = document.getElementById('search-input');
const filterShift = document.getElementById('filter-shift');
const filterStatus = document.getElementById('filter-status');
const filterDate = document.getElementById('filter-date');
const addBtn = document.getElementById('add-btn');

const productModal = document.getElementById('product-modal');
const taskForm = document.getElementById('task-form');
const taskNameInput = document.getElementById('task-name');
const taskDescInput = document.getElementById('task-desc');
const taskDateInput = document.getElementById('task-date');
const taskShiftInput = document.getElementById('task-shift-input');

const updateModal = document.getElementById('update-modal');
const updateForm = document.getElementById('update-form');
const updateTaskId = document.getElementById('update-task-id');

// Change Password Modal
const changePassBtn = document.getElementById('change-pass-btn');
const changePasswordModal = document.getElementById('change-password-modal');
const closeChangePassModalBtn = document.getElementById('close-change-pass-modal-btn');
const cancelChangePassBtn = document.getElementById('cancel-change-pass-btn');
const changePasswordForm = document.getElementById('change-password-form');
const oldPassInput = document.getElementById('old-password');
const newPassInput = document.getElementById('new-password');
const confirmPassInput = document.getElementById('confirm-password');
const changePassErr = document.getElementById('change-pass-error');
const updateDone = document.getElementById('update-done');

// Violation Log Modal
const violationsBtn = document.getElementById('violations-btn');
const violationsModal = document.getElementById('violations-modal');
const closeViolationsModalBtn = document.getElementById('close-violations-modal-btn');
const closeViolationsBtn = document.getElementById('close-violations-btn');
const adminViolationSection = document.getElementById('admin-violation-section');
const addViolationForm = document.getElementById('add-violation-form');
const violationEmployeeSelect = document.getElementById('violation-employee-select');
const violationContentInput = document.getElementById('violation-content');
const violationFineInput = document.getElementById('violation-fine');
const violationsTableBody = document.getElementById('violations-table-body');
const thEmployeeName = document.getElementById('th-employee-name');
const violationsModalTitle = document.getElementById('violations-modal-title');
const backToSummaryBtn = document.getElementById('back-to-summary-btn');

const monthlyViolationSection = document.getElementById('monthly-violation-summary');
const monthlySummaryList = document.getElementById('monthly-summary-list');

// Violation Summary Modal
const showViolationSummaryBtn = document.getElementById('show-violation-summary-btn');
const violationSummaryModal = document.getElementById('violation-summary-modal');
const closeViolationSummaryModalBtn = document.getElementById('close-violation-summary-modal-btn');
const closeViolationSummaryBtn = document.getElementById('close-violation-summary-btn');
const violationSummaryTableBody = document.getElementById('violation-summary-table-body');

const usersModal = document.getElementById('users-modal');
const usersTableBody = document.getElementById('users-table-body');
const adminAddUserForm = document.getElementById('admin-add-user-form');

// --- 4. AUTHENTICATION LOGIC ---
const loadInitialData = async () => {
    try {
        await Promise.all([fetchUsers(), fetchTasks()]);
        renderHeader();
        renderTasks();
    } catch (e) {
        console.error("Lỗi tải dữ liệu", e);
    }
};

const checkAuth = () => {
    if (currentUser && localStorage.getItem('token')) {
        authScreen.classList.add('hidden');
        appScreen.classList.remove('hidden');
        if (!filterDate.value) {
            filterDate.value = new Date().toISOString().split('T')[0];
        }
        loadInitialData();
    } else {
        authScreen.classList.remove('hidden');
        appScreen.classList.add('hidden');
    }
};

const renderHeader = () => {
    currentUserNameEl.textContent = currentUser.name;
    if (currentUser.role === 'admin') {
        currentUserRoleEl.textContent = "Quản trị";
        currentUserRoleEl.className = "badge success";
        manageUsersBtn.classList.remove('hidden');
        addBtn.classList.remove('hidden');
    } else {
        currentUserRoleEl.textContent = "Nhân sự Ca";
        currentUserRoleEl.className = "badge primary";
        manageUsersBtn.classList.add('hidden');
        addBtn.classList.add('hidden');
    }
};

tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('active'); tabRegister.classList.remove('active');
    formLogin.classList.remove('hidden'); formRegister.classList.add('hidden');
});
tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('active'); tabLogin.classList.remove('active');
    formRegister.classList.remove('hidden'); formLogin.classList.add('hidden');
});

formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = document.getElementById('login-username').value.trim();
    const p = document.getElementById('login-password').value.trim();
    
    try {
        const response = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: u, password: p })
        });
        
        if (response.ok) {
            const data = await response.json();
            localStorage.setItem('token', data.token); 
            currentUser = data.user; 
            saveCurrentUser();
            formLogin.reset();
            loginErr.classList.add('hidden');
            checkAuth();
        } else {
            loginErr.classList.remove('hidden');
        }
    } catch (error) {
        console.error("Lỗi đăng nhập:", error);
        loginErr.classList.remove('hidden'); 
    }
});

formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    const n = document.getElementById('reg-name').value.trim();
    const u = document.getElementById('reg-username').value.trim();
    const p = document.getElementById('reg-password').value.trim();
    
    try {
        const response = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: n, username: u, password: p, role: 'employee' })
        });
        
        if (response.ok) {
            formRegister.reset();
            regErr.classList.add('hidden');
            regSuccess.classList.remove('hidden');
            setTimeout(() => { regSuccess.classList.add('hidden'); tabLogin.click(); }, 2000);
        } else {
            regErr.classList.remove('hidden'); 
        }
    } catch (error) {
        console.error("Lỗi đăng ký:", error);
        regErr.classList.remove('hidden');
    }
});

logoutBtn.addEventListener('click', () => {
    currentUser = null;
    localStorage.removeItem('token');
    saveCurrentUser();
    checkAuth();
});

// --- 5. ADMIN MANAGE USERS ---
const fetchUsers = async () => {
    try {
        const res = await apiFetch('/users');
        if (res.ok) {
            users = await res.json();
        }
    } catch(e) { console.error(e); }
};

const renderAdminUsers = () => {
    usersTableBody.innerHTML = '';
    users.forEach(u => {
        const tr = document.createElement('tr');
        // Không cho tự đổi quyền của mình để tránh mất quyền Admin vô ý
        const isSelf = currentUser && (u.username === currentUser.username);
        
        tr.innerHTML = `
            <td style="padding:10px; border-bottom:1px solid var(--border-color);">${u.name}</td>
            <td style="padding:10px; border-bottom:1px solid var(--border-color); font-family:monospace;">${u.username}</td>
            <td style="padding:10px; border-bottom:1px solid var(--border-color); text-align:center;">
                ${isSelf ? 
                    (u.role === 'admin' ? '<span class="badge success">Admin (Bạn)</span>' : '<span class="badge primary">Nhân viên</span>') :
                    `<select class="role-update-select" data-id="${u.id}" style="padding:4px 8px; border-radius:4px; border:1px solid var(--border-color); font-size:12px; cursor:pointer;">
                        <option value="employee" ${u.role === 'employee' ? 'selected' : ''}>Nhân viên</option>
                        <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                    </select>`
                }
            </td>
        `;
        usersTableBody.appendChild(tr);
    });

    document.querySelectorAll('.role-update-select').forEach(select => {
        select.addEventListener('change', async (e) => {
            const userId = e.target.dataset.id;
            const newRole = e.target.value;
            if (confirm(`Xác nhận đổi quyền tài khoản này thành ${newRole === 'admin' ? 'Quản trị viên' : 'Nhân viên'}?`)) {
                await updateRole(userId, newRole);
            } else {
                // Reset lại giá trị cũ nếu hủy
                await fetchUsers();
                renderAdminUsers();
            }
        });
    });
};

const updateRole = async (userId, newRole) => {
    try {
        const res = await apiFetch(`/users/${userId}/role`, {
            method: 'PUT',
            body: JSON.stringify({ role: newRole })
        });
        if (res.ok) {
            alert('Cập nhật quyền hạn thành công!');
            await fetchUsers();
            renderAdminUsers();
        }
    } catch (e) { console.error(e); }
};

manageUsersBtn.addEventListener('click', async () => {
    usersModal.classList.remove('hidden');
    await fetchUsers();
    renderAdminUsers();
});
document.getElementById('close-users-modal-btn').addEventListener('click', () => usersModal.classList.add('hidden'));
document.getElementById('close-users-btn').addEventListener('click', () => usersModal.classList.add('hidden'));

adminAddUserForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const n = document.getElementById('admin-add-name').value.trim();
    const u = document.getElementById('admin-add-username').value.trim();
    const p = document.getElementById('admin-add-password').value.trim();
    const r = document.getElementById('admin-add-role').value;
    const err = document.getElementById('admin-reg-error');
    
    try {
        const response = await apiFetch('/users', {
            method: 'POST',
            body: JSON.stringify({ name: n, username: u, password: p, role: r })
        });
        
        if (response.ok) {
            err.classList.add('hidden');
            adminAddUserForm.reset();
            await fetchUsers();
            renderAdminUsers();
            alert('Đã tạo thẻ tài khoản thành công!');
        } else {
            err.classList.remove('hidden');
        }
    } catch (error) {
        console.error("Lỗi tạo nhân viên:", error);
    }
});

// --- 6. TASK Logic ---
const fetchTasks = async () => {
    try {
        const res = await apiFetch('/tasks');
        if (res.ok) {
            tasks = await res.json();
        }
    } catch(e) { console.error(e); }
};

const getUserNameById = (uid) => {
    if (!uid) return '<span class="text-muted">--</span>';
    const u = users.find(x => x.id == uid); // API có thể trả về id dạng số
    return u ? u.name : '<span class="text-muted">Không rõ</span>';
};

const renderDashboard = () => {
    [1, 2, 3].forEach(shift => {
        document.getElementById(`stat-c${shift}-total`).textContent = 0;
        document.getElementById(`stat-c${shift}-done`).textContent = 0;
        document.getElementById(`stat-c${shift}-processing`).textContent = 0;
        document.getElementById(`stat-c${shift}-pending`).textContent = 0;
    });

    const selectedDate = filterDate.value;

    tasks.forEach(p => {
        if (p.assignmentDate === selectedDate && p.shift >= 1 && p.shift <= 3) {
            const shift = p.shift;
            document.getElementById(`stat-c${shift}-total`).textContent = parseInt(document.getElementById(`stat-c${shift}-total`).textContent) + 1;
            
            if (p.status === 'completed' || p.status === 'completed_late') {
                document.getElementById(`stat-c${shift}-done`).textContent = parseInt(document.getElementById(`stat-c${shift}-done`).textContent) + 1;
            } else if (p.status === 'processing') {
                document.getElementById(`stat-c${shift}-processing`).textContent = parseInt(document.getElementById(`stat-c${shift}-processing`).textContent) + 1;
            } else {
                document.getElementById(`stat-c${shift}-pending`).textContent = parseInt(document.getElementById(`stat-c${shift}-pending`).textContent) + 1;
            }
        }
    });
};

const renderTasks = () => {
    if (!currentUser) return;

    renderDashboard();
    
    const searchTerm = searchInput.value.toLowerCase();
    const shiftFilter = filterShift.value;
    const statusFilter = filterStatus.value;
    const dateFilter = filterDate.value;
    const currentShift = getCurrentShift();

    const filtered = tasks.filter(p => {
        const matchName = p.name.toLowerCase().includes(searchTerm) || (p.desc && p.desc.toLowerCase().includes(searchTerm));
        const matchShift = shiftFilter !== "" ? p.shift == shiftFilter : true;
        const matchStatus = statusFilter !== "" 
            ? (statusFilter === 'completed' ? p.status.startsWith('completed') : !p.status.startsWith('completed')) 
            : true;
        const matchDate = dateFilter !== "" ? p.assignmentDate === dateFilter : true;
        return matchName && matchShift && matchStatus && matchDate;
    });

    tableBody.innerHTML = '';
    if (filtered.length === 0) {
        emptyState.classList.remove('hidden');
        document.getElementById('product-table').classList.add('hidden');
    } else {
        emptyState.classList.add('hidden');
        document.getElementById('product-table').classList.remove('hidden');

        filtered.forEach(task => {
            const tr = document.createElement('tr');
            
            let rowClass = '';
            const window = getShiftWindow(task);
            const now = new Date();
            const isOpen = window ? now.getTime() >= window.start.getTime() : true;

            if (task.shift == currentShift && task.status !== 'completed' && task.status !== 'completed_late') {
                rowClass = 'highlight-row';
            } else if (task.status === 'pending' && window && now.getTime() > window.start.getTime() && task.shift !== currentShift) {
                rowClass = 'warning-row';
            }
            tr.className = rowClass;

            const shiftText = task.shift == 0 ? "Ngoài giờ" : `Ca ${task.shift}`;
            
            let statusBadge = '';
            if (task.status === 'pending') statusBadge = `<span class="badge danger">Chưa hoàn thành</span>`;
            else if (task.status === 'processing') statusBadge = `<span class="badge primary">Đang làm</span>`;
            else if (task.status === 'completed_late') statusBadge = `<span class="badge" style="background-color: #f59e0b; color: #fff;">Xong muộn</span>`;
            else statusBadge = `<span class="badge success">Đã xong</span>`;
            
            let actionHtml = '';
            if (task.status === 'pending') {
                actionHtml = `<button class="btn btn-primary btn-sm accept-btn" data-id="${task.id}" style="background-color: #16a34a; border-color: #16a34a;"><i data-lucide="check" style="width:14px;height:14px;margin-right:4px;"></i>Hoàn thành</button>`;
            } else if (task.status === 'processing') {
                if (task.assigneeId == currentUser.id) {
                    actionHtml = `<button class="btn btn-secondary btn-sm edit-btn" data-id="${task.id}">Cập nhật</button>`;
                } else {
                    actionHtml = `<span class="text-muted" style="font-size:12px;">Đang làm</span>`;
                }
            } else if (task.status === 'completed' || task.status === 'completed_late') {
                if (currentUser.role !== 'admin') {
                    actionHtml = `<i data-lucide="check-circle" class="text-success w-5 h-5"></i>`;
                } else {
                    actionHtml = '';
                }
            }

            if (currentUser.role === 'admin') {
                actionHtml += ` <button class="icon-btn delete delete-btn" data-id="${task.id}" title="Xóa"><i data-lucide="trash-2"></i></button>`;
            }

            tr.innerHTML = `
                <td class="product-name">${task.name}</td>
                <td style="white-space:normal; max-width:200px; color:var(--text-muted); font-size:13px;">${task.desc || '--'}</td>
                <td><b>${shiftText}</b></td>
                <td>${getUserNameById(task.assigneeId)}</td>
                <td>${statusBadge}</td>
                <td><div style="font-weight:600; color:var(--primary-color);">${task.assignmentDate || '--'}</div><div style="font-size:10px; color:var(--text-muted);">${formatDate(task.createdAt)}</div></td>
                <td class="actions-col">${actionHtml}</td>
            `;
            tableBody.appendChild(tr);
        });
        
        lucide.createIcons();

        document.querySelectorAll('.accept-btn').forEach(btn => btn.addEventListener('click', (e) => completeTaskDirectly(e.currentTarget.dataset.id)));
        document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', (e) => openUpdateModal(e.currentTarget.dataset.id)));
        document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', (e) => deleteTask(e.currentTarget.dataset.id)));
    }
};

const completeTaskDirectly = async (id) => {
    try {
        const p = tasks.find(x => x.id == id);
        const window = getShiftWindow(p);
        const now = new Date();
        const isLate = window ? now.getTime() > window.end.getTime() : false;
        const finalStatus = isLate ? 'completed_late' : 'completed';

        const resAccept = await apiFetch(`/tasks/${id}/accept`, { method: 'PUT' });
        if (resAccept.ok) {
            const resStatus = await apiFetch(`/tasks/${id}/status`, {
                method: 'PUT',
                body: JSON.stringify({ status: finalStatus })
            });
            if (resStatus.ok) {
                await fetchTasks();
                renderTasks();
            }
        }
    } catch(e) { console.error(e); }
};

const deleteTask = async (id) => {
    if (confirm('Xóa công việc này khỏi hệ thống?')) {
        try {
            const res = await apiFetch(`/tasks/${id}`, { method: 'DELETE' });
            if (res.ok) {
                await fetchTasks();
                renderTasks();
            }
        } catch(e) { console.error(e); }
    }
};

const openAddModal = () => { 
    taskForm.reset(); 
    taskDateInput.value = new Date().toISOString().split('T')[0]; // Mặc định là ngày hôm nay
    const cShift = getCurrentShift();
    if (cShift >= 1 && cShift <= 3) {
        taskShiftInput.value = cShift.toString();
    }
    productModal.classList.remove('hidden'); 
};
const closeAddModal = () => { productModal.classList.add('hidden'); };

const openUpdateModal = (id) => {
    const p = tasks.find(x => x.id == id);
    if(p) {
        updateTaskId.value = id; 
        updateDone.checked = (p.status.startsWith('completed'));
        updateModal.classList.remove('hidden');
    }
};
const closeUpdateModal = () => { updateModal.classList.add('hidden'); };

taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
        const res = await apiFetch('/tasks', {
            method: 'POST',
            body: JSON.stringify({
                name: taskNameInput.value.trim(),
                desc: taskDescInput.value.trim(),
                shift: parseInt(taskShiftInput.value),
                assignmentDate: taskDateInput.value
            })
        });
        if (res.ok) {
            await fetchTasks();
            renderTasks();
            closeAddModal();
        }
    } catch(e) { console.error(e); }
});

updateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = updateTaskId.value;
    const p = tasks.find(x => x.id == id);
    if (!p) return;
    
    let newStatus = updateDone.checked ? 'completed' : 'processing';
    if (updateDone.checked) {
        const window = getShiftWindow(p);
        const now = new Date();
        const isLate = window ? now.getTime() > window.end.getTime() : false;
        newStatus = isLate ? 'completed_late' : 'completed';
    }

    try {
        const res = await apiFetch(`/tasks/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status: newStatus })
        });
        if (res.ok) {
            await fetchTasks();
            renderTasks();
            closeUpdateModal();
        }
    } catch(e) { console.error(e); }
});

addBtn.addEventListener('click', openAddModal);
document.getElementById('cancel-btn').addEventListener('click', closeAddModal);
document.getElementById('close-modal-btn').addEventListener('click', closeAddModal);
document.getElementById('cancel-update-btn').addEventListener('click', closeUpdateModal);
document.getElementById('close-update-btn').addEventListener('click', closeUpdateModal);

searchInput.addEventListener('input', renderTasks);
filterShift.addEventListener('change', renderTasks);
filterStatus.addEventListener('change', renderTasks);
filterDate.addEventListener('change', renderTasks);

// --- 6. CHANGE PASSWORD ---
changePassBtn.addEventListener('click', () => {
    changePasswordModal.classList.remove('hidden');
    changePassErr.classList.add('hidden');
    changePasswordForm.reset();
});

const closeChangePassModal = () => changePasswordModal.classList.add('hidden');
closeChangePassModalBtn.addEventListener('click', closeChangePassModal);
cancelChangePassBtn.addEventListener('click', closeChangePassModal);

changePasswordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const oldP = oldPassInput.value;
    const newP = newPassInput.value;
    const confirmP = confirmPassInput.value;

    if (newP.length < 4) {
        changePassErr.textContent = "Mật khẩu mới quá ngắn!";
        changePassErr.classList.remove('hidden');
        return;
    }

    if (newP !== confirmP) {
        changePassErr.textContent = "Xác nhận mật khẩu không khớp!";
        changePassErr.classList.remove('hidden');
        return;
    }

    try {
        const response = await apiFetch('/users/change-password', {
            method: 'PUT',
            body: JSON.stringify({ oldPassword: oldP, newPassword: newP })
        });

        if (response.ok) {
            alert("Đổi mật khẩu thành công! Vui lòng đăng nhập lại.");
            closeChangePassModal();
            logoutBtn.click();
        } else {
            const msg = await response.text();
            changePassErr.textContent = msg || "Lỗi khi đổi mật khẩu!";
            changePassErr.classList.remove('hidden');
        }
    } catch (error) {
        console.error("Lỗi đổi mật khẩu:", error);
    }
});

// --- 7. VIOLATION LOG ---
const fetchViolations = async () => {
    try {
        const res = await apiFetch('/violations');
        if (res.ok) {
            const data = await res.json();
            renderViolations(data);
        }
    } catch(e) { console.error(e); }
};

const thViolationActions = document.getElementById('th-violation-actions');

const renderViolations = (list) => {
    violationsTableBody.innerHTML = '';
    const isAdmin = currentUser && currentUser.role === 'admin';
    
    if (!isAdmin) {
        thEmployeeName.classList.add('hidden');
        if (thViolationActions) thViolationActions.classList.add('hidden');
    } else {
        thEmployeeName.classList.remove('hidden');
        if (thViolationActions) thViolationActions.classList.remove('hidden');
    }

    list.forEach(v => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="padding:10px; border-bottom:1px solid var(--border-color); font-size:12px; color:var(--text-muted);">${formatDate(v.createdAt)}</td>
            ${isAdmin ? `<td style="padding:10px; border-bottom:1px solid var(--border-color); font-weight:600;">${v.employee.name}</td>` : ''}
            <td style="padding:10px; border-bottom:1px solid var(--border-color); color:#b91c1c;">${v.content}</td>
            <td style="padding:10px; border-bottom:1px solid var(--border-color); text-align:right; font-weight:600; color:#ef4444;">${v.fineAmount ? v.fineAmount.toLocaleString('vi-VN') : 0}đ</td>
            ${isAdmin ? `<td style="padding:10px; border-bottom:1px solid var(--border-color); text-align:right;">
                <button class="icon-btn edit-violation-btn" data-id="${v.id}" data-content="${v.content}" data-fine="${v.fineAmount || 0}" style="padding:4px;" title="Sửa"><i data-lucide="edit-2" style="width:14px;height:14px;"></i></button>
                <button class="icon-btn delete-violation-btn" data-id="${v.id}" style="padding:4px;color:#ef4444;" title="Xóa"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>
            </td>` : ''}
        `;
        violationsTableBody.appendChild(tr);
    });
    
    lucide.createIcons();
    document.querySelectorAll('.edit-violation-btn').forEach(btn => btn.addEventListener('click', editViolation));
    document.querySelectorAll('.delete-violation-btn').forEach(btn => btn.addEventListener('click', deleteViolation));
};

const editViolation = async (e) => {
    const btn = e.currentTarget;
    const id = btn.dataset.id;
    const oldContent = btn.dataset.content;
    const oldFine = btn.dataset.fine;
    
    const newContent = prompt("Nhập nội dung lỗi mới:", oldContent);
    if (newContent === null) return;
    
    let newFine = prompt("Nhập số tiền phạt mới (đ):", oldFine);
    if (newFine === null) return;
    newFine = parseFloat(newFine) || 0;
    
    try {
        const res = await apiFetch(`/violations/${id}`, {
            method: 'PUT',
            body: JSON.stringify({ content: newContent, fineAmount: newFine })
        });
        if (res.ok) await fetchViolations();
    } catch(err) { console.error(err); }
};

const deleteViolation = async (e) => {
    if(!confirm("Bạn có chắc chắn muốn xóa lỗi này?")) return;
    const id = e.currentTarget.dataset.id;
    try {
        const res = await apiFetch(`/violations/${id}`, { method: 'DELETE' });
        if (res.ok) await fetchViolations();
    } catch(err) { console.error(err); }
};

const fetchMonthlyViolations = async (userId) => {
    try {
        const res = await apiFetch(`/violations/user/${userId}/monthly`);
        if (res.ok) {
            const data = await res.json();
            renderMonthlyViolations(data);
        }
    } catch(e) { console.error(e); }
};

const renderMonthlyViolations = (data) => {
    monthlySummaryList.innerHTML = '';
    if (data.length > 0) {
        monthlyViolationSection.classList.remove('hidden');
        data.forEach(item => {
            const div = document.createElement('div');
            div.style = "background:#fff; padding:8px 12px; border-radius:6px; border:1px solid #cbd5e1; font-size:12px;";
            div.innerHTML = `<b style="color:#64748b">${item.month}:</b> <span style="color:#ef4444; font-weight:700">${item.totalFine.toLocaleString('vi-VN')}đ</span>`;
            monthlySummaryList.appendChild(div);
        });
    } else {
        monthlyViolationSection.classList.add('hidden');
    }
};

violationsBtn.addEventListener('click', async () => {
    violationsModal.classList.remove('hidden');
    violationsModalTitle.textContent = "Bảng Lỗi & Nhắc Nhở";
    backToSummaryBtn.classList.add('hidden');
    if (currentUser && currentUser.role === 'admin') {
        adminViolationSection.classList.remove('hidden');
        showViolationSummaryBtn.classList.remove('hidden');
        await fetchUsers();
        violationEmployeeSelect.innerHTML = '<option value="">-- Chọn nhân viên --</option>';
        users.filter(u => u.role !== 'admin').forEach(u => {
            const opt = document.createElement('option');
            opt.value = u.id;
            opt.textContent = u.name;
            violationEmployeeSelect.appendChild(opt);
        });
    } else {
        adminViolationSection.classList.add('hidden');
        // Đối với nhân viên, load thêm thống kê tháng của chính họ
        fetchMonthlyViolations(currentUser.id);
    }
    await fetchViolations();
});

const closeViolationsModal = () => violationsModal.classList.add('hidden');
closeViolationsModalBtn.addEventListener('click', closeViolationsModal);
closeViolationsBtn.addEventListener('click', closeViolationsModal);

addViolationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const eid = violationEmployeeSelect.value;
    const content = violationContentInput.value.trim();
    if (!eid || !content) return;

    try {
        const res = await apiFetch('/violations', {
            method: 'POST',
            body: JSON.stringify({ 
                employeeId: eid, 
                content: content,
                fineAmount: parseFloat(violationFineInput.value) || 0
            })
        });
        if (res.ok) {
            violationContentInput.value = '';
            violationFineInput.value = '';
            await fetchViolations();
        }
    } catch(e) { console.error(e); }
});

// --- 8. VIOLATION SUMMARY ---
const fetchViolationSummary = async () => {
    try {
        const monthInput = document.getElementById('summary-month-filter');
        const month = monthInput ? monthInput.value : '';
        const url = `/violations/summary${month ? '?month=' + month : ''}`;
        const res = await apiFetch(url);
        if (res.ok) {
            const data = await res.json();
            renderViolationSummary(data);
        }
    } catch(e) { console.error(e); }
};

const renderViolationSummary = (data) => {
    violationSummaryTableBody.innerHTML = '';
    data.forEach(item => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="padding:12px; border-bottom:1px solid var(--border-color); font-weight:600;">
                <a href="#" class="employee-link" data-id="${item.employeeId}" data-name="${item.employeeName}" style="color:var(--primary-color); text-decoration:none;">${item.employeeName}</a>
            </td>
            <td style="padding:12px; border-bottom:1px solid var(--border-color); text-align:center;">
                <span class="badge" style="background:${item.totalViolations > 0 ? '#fee2e2' : '#f0fdf4'}; color:${item.totalViolations > 0 ? '#b91c1c' : '#16a34a'}; font-size:14px;">
                    ${item.totalViolations}
                </span>
            </td>
            <td style="padding:12px; border-bottom:1px solid var(--border-color); text-align:right; font-weight:700; color:#ef4444;">${item.totalFineAmount.toLocaleString('vi-VN')}đ</td>
            <td style="padding:12px; border-bottom:1px solid var(--border-color); color:var(--text-muted); font-size:13px;">${item.latestViolationContent}</td>
            <td style="padding:12px; border-bottom:1px solid var(--border-color); color:var(--text-muted); font-size:12px;">${item.latestDate ? formatDate(item.latestDate) : '-'}</td>
        `;
        violationSummaryTableBody.appendChild(tr);
    });

    // Thêm sự kiện click cho các link nhân viên
    document.querySelectorAll('.employee-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const id = e.target.getAttribute('data-id');
            const name = e.target.getAttribute('data-name');
            fetchViolationsByUser(id, name);
        });
    });
};

document.getElementById('summary-month-filter')?.addEventListener('change', fetchViolationSummary);

const fetchViolationsByUser = async (userId, userName) => {
    try {
        const monthInput = document.getElementById('summary-month-filter');
        const month = monthInput ? monthInput.value : '';
        const url = `/violations/user/${userId}${month ? '?month=' + month : ''}`;
        
        const res = await apiFetch(url);
        const res2 = await apiFetch(`/violations/user/${userId}/monthly`);
        
        if (res.ok) {
            const data = await res.json();
            violationSummaryModal.classList.add('hidden');
            violationsModal.classList.remove('hidden');
            
            // Cập nhật giao diện chi tiết
            violationsModalTitle.textContent = `Lịch sử lỗi: ${userName}`;
            backToSummaryBtn.classList.remove('hidden');
            showViolationSummaryBtn.classList.add('hidden');
            adminViolationSection.classList.add('hidden');
            
            renderViolations(data);
            if (res2.ok) {
                const data2 = await res2.json();
                renderMonthlyViolations(data2);
            }
        }
    } catch(e) { console.error(e); }
};

backToSummaryBtn.addEventListener('click', () => {
    violationsModal.classList.add('hidden');
    violationSummaryModal.classList.remove('hidden');
    fetchViolationSummary();
});

showViolationSummaryBtn.addEventListener('click', async () => {
    violationsModal.classList.add('hidden');
    violationSummaryModal.classList.remove('hidden');
    await fetchViolationSummary();
});

const closeViolationSummary = () => violationSummaryModal.classList.add('hidden');
closeViolationSummaryModalBtn.addEventListener('click', closeViolationSummary);
closeViolationSummaryBtn.addEventListener('click', closeViolationSummary);

checkAuth();
lucide.createIcons();

