const UI = {
    renderIngredients() {
        const list = document.getElementById('ingredient-list');
        list.innerHTML = Storage.getIngredients().map((i, idx) => `
            <div class="card">
                <div style="display:flex; justify-content:space-between;">
                    <strong>${i.name}</strong>
                    <button class="danger" style="padding:2px 5px" onclick="deleteIngredient(${idx})">Delete</button>
                </div>
                <small>${i.purchaseQty}oz pack | ${i.cal} cal</small>
            </div>
        `).join('');
    },
    renderRecipes() {
        const list = document.getElementById('recipe-list');
        list.innerHTML = Storage.getRecipes().map((r, idx) => {
            const m = calculateRecipeMacros(r);
            return `
                <div class="card">
                    <div style="display:flex; justify-content:space-between;">
                        <h3>${r.name}</h3>
                        <div>
                            <button style="padding:2px 5px; background:#28a745" onclick="duplicateRecipe(${idx})">Copy</button>
                            <button class="danger" style="padding:2px 5px" onclick="deleteRecipe(${idx})">Delete</button>
                        </div>
                    </div>
                    <small>${m.cal.toFixed(0)} kcal | P: ${m.pro.toFixed(1)}g | C: ${m.carb.toFixed(1)}g</small>
                </div>`;
        }).join('');
    },
    renderPlanner() {
        const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        const grid = document.getElementById('weekly-grid');
        const recipes = Storage.getRecipes();
        const plan = Storage.getPlan();
        
        grid.innerHTML = days.map(day => {
            const p = plan.find(x => x.day === day);
            const recipe = recipes.find(r => r.name === p?.recipeName);
            const m = recipe ? calculateRecipeMacros(recipe) : { cal: 0, pro: 0, carb: 0 };
            
            return `
                <div class="day-card" style="${recipe ? 'border-color:#007bff; background:#f8fbff' : ''}">
                    <strong>${day}</strong>
                    <select onchange="updatePlan('${day}', this.value)">
                        <option value="">- No Meal -</option>
                        ${recipes.map(r => `<option value="${r.name}" ${p?.recipeName === r.name ? 'selected' : ''}>${r.name}</option>`).join('')}
                    </select>
                    <div class="day-stats">
                        <b>${m.cal.toFixed(0)}</b> kcal<br>
                        P: ${m.pro.toFixed(0)}g C: ${m.carb.toFixed(0)}g
                    </div>
                </div>`;
        }).join('');
    },
    renderShoppingList(report) {
        document.getElementById('shopping-results').innerHTML = report.map(i => `
            <div class="card"><strong>Buy ${i.units}x ${i.name}</strong><br><small>Leftover: ${i.leftover.toFixed(1)}oz</small></div>
        `).join('');
    }
};

function updatePlan(day, recipeName) {
    let plan = Storage.getPlan().filter(p => p.day !== day);
    if (recipeName) plan.push({ day, recipeName });
    Storage.save('mealplan', plan);
    UI.renderPlanner();
    generateShoppingList();
}

function showSection(id) {
    document.querySelectorAll('section').forEach(s => s.style.display = 'none');
    document.getElementById(id + '-section').style.display = 'block';
    if (id === 'planner') { UI.renderPlanner(); generateShoppingList(); }
    if (id === 'ingredients') UI.renderIngredients();
    if (id === 'recipes') UI.renderRecipes();
}

window.onload = () => { UI.renderIngredients(); UI.renderRecipes(); };
