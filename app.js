function calculateRecipeMacros(recipe) {
    const ingredients = Storage.getIngredients();
    let totals = { cal: 0, pro: 0, fat: 0, carb: 0, fiber: 0, sugar: 0, sod: 0 };
    recipe.ingredients.forEach(item => {
        const ing = ingredients.find(i => i.name === item.name);
        if (ing) {
            const ratio = item.amount / ing.purchaseQty;
            Object.keys(totals).forEach(key => totals[key] += (ing[key] || 0) * ratio);
        }
    });
    return totals;
}

function addIngredientRow() {
    const container = document.getElementById('recipe-ingredients-input');
    const ingredients = Storage.getIngredients();
    const row = document.createElement('div');
    row.className = 'ingredient-row';
    row.innerHTML = `
        <select class="rec-ing-select">${ingredients.map(i => `<option value="${i.name}">${i.name}</option>`).join('')}</select>
        <input type="number" class="rec-ing-qty" placeholder="oz" step="0.1">
        <button type="button" class="danger" onclick="this.parentElement.remove()">X</button>`;
    container.appendChild(row);
}

function duplicateRecipe(index) {
    const recipes = Storage.getRecipes();
    const copy = { ...recipes[index], name: `${recipes[index].name} (Copy)` };
    recipes.push(copy);
    Storage.save('recipes', recipes);
    UI.renderRecipes();
}

function deleteIngredient(index) {
    const ings = Storage.getIngredients();
    ings.splice(index, 1);
    Storage.save('ingredients', ings);
    UI.renderIngredients();
}

function deleteRecipe(index) {
    const recipes = Storage.getRecipes();
    recipes.splice(index, 1);
    Storage.save('recipes', recipes);
    UI.renderRecipes();
}

function generateShoppingList() {
    const plan = Storage.getPlan();
    const recipes = Storage.getRecipes();
    const ingredients = Storage.getIngredients();
    const planPeople = Storage.getPlanPeople();
    let needed = {};
    plan.forEach(p => {
        const recipe = recipes.find(r => r.name === p.recipeName);
        if (recipe) {
            const scale = planPeople / (recipe.servings || 1);
            recipe.ingredients.forEach(i => needed[i.name] = (needed[i.name] || 0) + (i.amount * scale));
        }
    });
    const report = Object.keys(needed).map(name => {
        const ing = ingredients.find(i => i.name === name);
        if (!ing) return null;
        const units = Math.ceil(needed[name] / ing.purchaseQty);
        return { name, units, leftover: (units * ing.purchaseQty) - needed[name] };
    }).filter(x => x);
    UI.renderShoppingList(report);
}

// Form listeners
document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('ingredient-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const ings = Storage.getIngredients();
        ings.push({
            name: document.getElementById('ing-name').value,
            purchaseQty: parseFloat(document.getElementById('ing-qty').value),
            cal: parseFloat(document.getElementById('ing-cal').value || 0),
            pro: parseFloat(document.getElementById('ing-pro').value || 0),
            fat: parseFloat(document.getElementById('ing-fat').value || 0),
            carb: parseFloat(document.getElementById('ing-carb').value || 0),
            fiber: parseFloat(document.getElementById('ing-fiber').value || 0),
            sugar: parseFloat(document.getElementById('ing-sugar').value || 0),
            sod: parseFloat(document.getElementById('ing-sod').value || 0)
        });
        Storage.save('ingredients', ings);
        UI.renderIngredients();
        e.target.reset();
    });

    document.getElementById('recipe-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const recipes = Storage.getRecipes();
        const rows = document.querySelectorAll('.ingredient-row');
        recipes.push({
            name: document.getElementById('rec-name').value,
            servings: parseFloat(document.getElementById('rec-servings').value) || 1,
            steps: document.getElementById('rec-steps').value,
            ingredients: Array.from(rows).map(r => ({
                name: r.querySelector('.rec-ing-select').value,
                amount: parseFloat(r.querySelector('.rec-ing-qty').value)
            }))
        });
        Storage.save('recipes', recipes);
        UI.renderRecipes();
        e.target.reset();
        document.getElementById('recipe-ingredients-input').innerHTML = '';
    });
});

