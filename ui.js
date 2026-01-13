const UI = {
    renderIngredients() {
        const list = document.getElementById('ingredient-list');
        list.innerHTML = Storage.getIngredients().map(i => `
            <div class="card"><strong>${i.name}</strong> (${i.purchaseQty}oz) - ${i.cal} cal</div>
        `).join('');
    },
    renderRecipes() {
        const list = document.getElementById('recipe-list');
        list.innerHTML = Storage.getRecipes().map(r => {
            const m = calculateRecipeMacros(r);
            return `<div class="card"><h3>${r.name}</h3><small>${m.cal.toFixed(0)} cal | P: ${m.pro.toFixed(1)}g</small></div>`;
        }).join('');
    },
    renderPlanner() {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const grid = document.getElementById('weekly-grid');
        const recipes = Storage.getRecipes();
        const plan = Storage.getPlan();
        grid.innerHTML = days.map(day => {
            const p = plan.find(x => x.day === day);
            return `
                <div class="day-card">
                    <strong>${day}</strong>
                    <select onchange="updatePlan('${day}', this.value)">
                        <option value="">-</option>
                        ${recipes.map(r => `<option value="${r.name}" ${p?.recipeName === r.name ? 'selected' : ''}>${r.name}</option>`).join('')}
                    </select>
                </div>`;
        }).join('');
    },
    renderShoppingList(report) {
        document.getElementById('shopping-results').innerHTML = report.map(i => `
            <div class="card"><strong>Buy ${i.units}x ${i.name}</strong> (Leftover: ${i.leftover.toFixed(1)}oz)</div>
        `).join('');
    }
};

function updatePlan(day, recipeName) {
    let plan = Storage.getPlan().filter(p => p.day !== day);
    if (recipeName) plan.push({ day, recipeName });
    Storage.save('mealplan', plan);
    generateShoppingList();
}

function showSection(id) {
    document.querySelectorAll('section').forEach(s => s.style.display = 'none');
    document.getElementById(id + '-section').style.display = 'block';
    if (id === 'planner') { UI.renderPlanner(); generateShoppingList(); }
}

window.onload = () => { UI.renderIngredients(); UI.renderRecipes(); };
