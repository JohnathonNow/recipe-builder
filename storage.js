const Storage = {
    save(key, data) { localStorage.setItem(key, JSON.stringify(data)); },
    load(key) {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    },
    getIngredients() { return this.load('ingredients'); },
    getRecipes() { return this.load('recipes'); },
    getPlan() { return this.load('mealplan'); },
    getPlanPeople() { return this.load('planPeople') || 1; }
};

function exportData() {
    const data = { ingredients: Storage.getIngredients(), recipes: Storage.getRecipes(), mealplan: Storage.getPlan() };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meal-planner-backup.json`;
    a.click();
}

function importData(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            Storage.save('ingredients', data.ingredients || []);
            Storage.save('recipes', data.recipes || []);
            Storage.save('mealplan', data.mealplan || []);
            location.reload();
        } catch (err) { alert("Invalid file format"); }
    };
    reader.readAsText(file);
}

function clearAllData() {
    if (confirm("Are you sure you want to delete everything?")) {
        localStorage.clear();
        location.reload();
    }
}
