import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  Wallet, TrendingUp, TrendingDown, Plus, Download,
  Search, Trash2, Pencil, Sun, Moon, X, Target,
  ArrowUpRight, ArrowDownLeft, LayoutDashboard
} from "lucide-react";
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from "recharts";

type Transaction = {
  id: string;
  title: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
};

const expenseCategories = [
  "Food", "Transport", "Shopping", "Bills",
  "Entertainment", "Health", "Education", "Other"
];

const incomeCategories = [
  "Salary", "Freelance", "Business", "Investment", "Other"
];

const colors = [
  "#10b981", "#6366f1", "#f59e0b", "#ec4899",
  "#06b6d4", "#a855f7", "#ef4444", "#64748b"
];

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

function stored<T,>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR",
    maximumFractionDigits: 2
  }).format(value);

const emptyForm = (): Omit<Transaction, "id"> => ({
  title: "", amount: 0, type: "expense",
  category: "Food", date: localDate()
});

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(
    () => stored("ef-transactions", [])
  );

  const [budgets, setBudgets] = useState<Record<string, number>>(
    () => stored("ef-budgets", {})
  );

  const [dark, setDark] = useState(
    () => stored("ef-theme", true)
  );

  const [month, setMonth] = useState(localDate().slice(0,7));
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [category, setCategory] = useState("all");
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");

  useEffect(() => {
    localStorage.setItem("ef-transactions", JSON.stringify(transactions));
    localStorage.setItem("ef-budgets", JSON.stringify(budgets));
    localStorage.setItem("ef-theme", JSON.stringify(dark));
  }, [transactions, budgets, dark]);

  const monthly = transactions.filter(t => t.date.startsWith(month));
  const income = monthly.filter(t => t.type === "income")
    .reduce((sum,t) => sum+t.amount,0);
  const expenses = monthly.filter(t => t.type === "expense")
    .reduce((sum,t) => sum+t.amount,0);

  const balance = income-expenses;
  const budget = budgets[month] ?? 0;
  const progress = budget > 0 ? expenses/budget*100 : 0;

  const pieData = expenseCategories.map(name => ({
    name,
    value: monthly.filter(t => t.type === "expense" && t.category === name)
      .reduce((sum,t) => sum+t.amount,0)
  })).filter(t => t.value > 0);

  const chartData = Array.from({length: 6}, (_,i) => {
    const [year, m] = month.split("-").map(Number);
    const d = new Date(year, m-1-i+5, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`;
    const items = transactions.filter(t => t.date.startsWith(key));
    return {
      name: d.toLocaleDateString("en-US",{month:"short"}),
      Income: items.filter(t=>t.type==="income").reduce((s,t)=>s+t.amount,0),
      Expense: items.filter(t=>t.type==="expense").reduce((s,t)=>s+t.amount,0)
    };
  }).reverse();

  const visible = monthly.filter(t =>
    (filter === "all" || filter === t.type) &&
    (category === "all" || category === t.category) &&
    `${t.title} ${t.category}`.toLowerCase().includes(query.toLowerCase())
  ).sort((a,b) => b.date.localeCompare(a.date));

  function openForm(item?: Transaction) {
    setEditing(item?.id ?? null);
    setForm(item ? {...item} : emptyForm());
    setError("");
    setModal(true);
  }

  function save(e: FormEvent) {
    e.preventDefault();

    if (!form.title.trim() || !Number.isFinite(form.amount) ||
        form.amount <= 0 || !form.date) {
      setError("Enter a valid title, amount and date.");
      return;
    }

    const item: Transaction = {
      ...form, title: form.title.trim(),
      amount: Math.round(form.amount*100)/100,
      id: editing || crypto.randomUUID()
    };

    setTransactions(old => editing
      ? old.map(t=>t.id===editing ? item : t)
      : [item,...old]);

    setMonth(item.date.slice(0,7));
    setModal(false);
  }

  function exportCSV() {
    const escape = (value: string) => {
      const safe = /^[=+\-@\t\r\n]/.test(value) ? "'" + value : value;
      return `"${safe.replaceAll('"','""')}"`;
    };

    const csv = [
      "Date,Title,Type,Category,Amount",
      ...visible.map(t => [
        t.date,escape(t.title),t.type,escape(t.category),t.amount
      ].join(","))
    ].join("\r\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"})
    );

    const a = document.createElement("a");
    a.href=url;
    a.download=`expenseflow-${month}.csv`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  return (
    <div className={`app ${dark ? "" : "light"}`}>
      <header>
        <div className="brand">
          <div className="logo"><TrendingUp size={25}/></div>
          <div>Expense<span>Flow</span><small>PERSONAL FINANCE</small></div>
        </div>
        <div className="actions">
          <button className="icon" aria-label="Toggle theme" onClick={()=>setDark(!dark)}>
            {dark ? <Sun size={19}/> : <Moon size={19}/>}
          </button>
          <button className="button" onClick={()=>openForm()}>
            <Plus size={18}/> Add transaction
          </button>
        </div>
      </header>

      <main>
        <section className="intro">
          <div>
            <span className="eyebrow"><LayoutDashboard size={15}/> FINANCIAL OVERVIEW</span>
            <h1>Make every rupee count.</h1>
            <p>Manage your money with clarity and confidence.</p>
          </div>
          <input aria-label="Select month" type="month" value={month}
            onChange={e=>{if(e.target.value)setMonth(e.target.value)}}/>
        </section>

        <section className="stats">
          {[
            {title:"Monthly balance", value:balance, symbol:Wallet, color:"#818cf8"},
            {title:"Total income", value:income, symbol:TrendingUp, color:"#10b981"},
            {title:"Total expenses", value:expenses, symbol:TrendingDown, color:"#fb7185"},
            {title:"Budget remaining", value:budget-expenses, symbol:Target, color:"#f59e0b"}
          ].map(({title,value,symbol:Icon,color})=>(
            <article className="panel stat" key={title}>
              <div className="stat-top">
                <span>{title}</span>
                <div className="stat-icon" style={{color,background:color+"18"}}><Icon size={22}/></div>
              </div>
              <h2>{title==="Budget remaining" && !budget ? "Not set" : money(value)}</h2>
              <small>Selected month</small>
            </article>
          ))}
        </section>

        <section className="panel budget">
          <div className="split">
            <div><h3>Monthly spending budget</h3><p>{money(expenses)} spent of {money(budget)}</p></div>
            <button className="secondary" onClick={()=>{
              setBudgetInput(String(budget || ""));setBudgetOpen(true);
            }}><Target size={17}/> Set budget</button>
          </div>
          <div className="progress">
            <div style={{
              width:`${Math.min(100,progress)}%`,
              background:progress>100?"#fb7185":"#10b981"
            }}/>
          </div>
          <small>{budget ? `${progress.toFixed(1)}% used${progress>100?" - Over budget":""}` : "Set a budget to track your spending."}</small>
        </section>

        <section className="charts">
          <article className="panel">
            <h3>Income vs expenses</h3>
            <p>Six-month cash flow</p>
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid vertical={false} strokeDasharray="3 5" stroke={dark?"#29364a":"#dce4ed"}/>
                  <XAxis dataKey="name" tick={{fill:"#94a3b8",fontSize:12}}/>
                  <YAxis tick={{fill:"#94a3b8",fontSize:11}}/>
                  <Tooltip formatter={v=>money(Number(v))}
                    contentStyle={{background:dark?"#152237":"#ffffff",border:"1px solid #64748b",borderRadius:12}}/>
                  <Legend/>
                  <Bar dataKey="Income" fill="#10b981" radius={[5,5,0,0]}/>
                  <Bar dataKey="Expense" fill="#818cf8" radius={[5,5,0,0]}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
          <article className="panel">
            <h3>Spending breakdown</h3><p>Expenses by category</p>
            {pieData.length ? <>
              <div className="pie">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name"
                      innerRadius="55%" outerRadius="90%" paddingAngle={4} stroke="none">
                      {pieData.map((_,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}
                    </Pie>
                    <Tooltip formatter={v=>money(Number(v))}/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="legend">
                {pieData.map((item,i)=><span key={item.name}>
                  <i style={{background:colors[i%colors.length]}}/>{item.name}
                </span>)}
              </div>
            </> : <div className="empty"><Wallet size={42}/><p>No expenses for this month</p></div>}
          </article>
        </section>

        <section className="panel history">
          <div className="split">
            <div><h3>Transactions</h3><p>Your monthly financial activity</p></div>
            <button className="secondary" onClick={exportCSV}><Download size={17}/> Export CSV</button>
          </div>

          <div className="filters">
            <div className="search"><Search size={18}/>
              <input placeholder="Search transactions..." value={query} onChange={e=>setQuery(e.target.value)}/>
            </div>
            <select aria-label="Transaction type" value={filter} onChange={e=>setFilter(e.target.value)}>
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
            <select aria-label="Category" value={category} onChange={e=>setCategory(e.target.value)}>
              <option value="all">All categories</option>
              {[...new Set([...expenseCategories,...incomeCategories])].map(c=><option key={c}>{c}</option>)}
            </select>
          </div>

          {visible.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr>
                  <th>Transaction</th><th>Category</th><th>Date</th><th>Amount</th><th>Actions</th>
                </tr></thead>
                <tbody>
                  {visible.map(t=><tr key={t.id}>
                    <td><div className="transaction">
                      <span className={`transaction-icon ${t.type}`}>
                        {t.type==="income"?<ArrowDownLeft size={20}/>:<ArrowUpRight size={20}/>}
                      </span>
                      <strong>{t.title}</strong>
                    </div></td>
                    <td><span className="tag">{t.category}</span></td>
                    <td>{t.date}</td>
                    <td className={t.type}>{t.type==="income"?"+":"-"}{money(t.amount)}</td>
                    <td><div className="actions">
                      <button className="icon" aria-label="Edit transaction" onClick={()=>openForm(t)}><Pencil size={15}/></button>
                      <button className="icon" aria-label="Delete transaction" onClick={()=>{
                        if(window.confirm("Delete this transaction?")){
                          setTransactions(old=>old.filter(x=>x.id!==t.id));
                        }
                      }}><Trash2 size={15}/></button>
                    </div></td>
                  </tr>)}
                </tbody>
              </table>
            </div>
          ) : <div className="empty">
            <Wallet size={45}/><h3>No transactions found</h3>
            <p>Add an income or expense to get started.</p>
            <button className="button" onClick={()=>openForm()}><Plus size={17}/> Add transaction</button>
          </div>}
        </section>

        <footer>
          <span>ExpenseFlow - Built by Satyam Vishwakarma</span>
          <a href="https://github.com/satyam7vishwakarma" target="_blank" rel="noreferrer">GitHub</a>
        </footer>
      </main>

      {modal && <div className="overlay" onClick={()=>setModal(false)}>
        <form className="panel modal" onSubmit={save} onClick={e=>e.stopPropagation()}>
          <div className="split">
            <h2>{editing?"Edit transaction":"New transaction"}</h2>
            <button type="button" className="icon" aria-label="Close" onClick={()=>setModal(false)}><X size={20}/></button>
          </div>

          <div className="type-switch">
            {(["expense","income"] as const).map(type=>
              <button type="button" key={type} className={form.type===type?"selected":""}
                onClick={()=>setForm({...form,type,category:type==="income"?"Salary":"Food"})}>
                {type==="income"?"Income":"Expense"}
              </button>
            )}
          </div>

          <label>Title
            <input required maxLength={100} value={form.title} placeholder="e.g. Grocery shopping"
              onChange={e=>setForm({...form,title:e.target.value})}/>
          </label>
          <label>Amount (INR)
            <input required type="number" min="0.01" step="0.01" value={form.amount||""}
              onChange={e=>setForm({...form,amount:Number(e.target.value)})}/>
          </label>
          <label>Category
            <select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
              {(form.type==="income"?incomeCategories:expenseCategories).map(c=><option key={c}>{c}</option>)}
            </select>
          </label>
          <label>Date
            <input required type="date" value={form.date} onChange={e=>setForm({...form,date:e.target.value})}/>
          </label>
          {error&&<p className="expense">{error}</p>}
          <button className="button full" type="submit">Save transaction</button>
        </form>
      </div>}

      {budgetOpen && <div className="overlay" onClick={()=>setBudgetOpen(false)}>
        <form className="panel modal" onClick={e=>e.stopPropagation()} onSubmit={e=>{
          e.preventDefault();
          const value=Number(budgetInput);
          if(Number.isFinite(value)&&value>=0){
            setBudgets(old=>({...old,[month]:value}));
            setBudgetOpen(false);
          }
        }}>
          <div className="split"><h2>Monthly budget</h2>
            <button type="button" aria-label="Close" className="icon" onClick={()=>setBudgetOpen(false)}><X size={20}/></button>
          </div>
          <label>Budget for {month}
            <input required type="number" min="0" step="0.01" value={budgetInput} onChange={e=>setBudgetInput(e.target.value)}/>
          </label>
          <button className="button full">Save budget</button>
        </form>
      </div>}
    </div>
  );
}