import React, { useState, useRef, useEffect } from "react";
import html2pdf from "html2pdf.js";
import "./App.css";

export default function App() {
  const [client, setClient] = useState({ name: "", address: "" });
  const [invoiceMeta, setInvoiceMeta] = useState({
    number: "INV-001",
    date: new Date().toISOString().slice(0, 10),
    taxRate: 18,
  });
  const [items, setItems] = useState([]);
  const [itemForm, setItemForm] = useState({ description: "", qty: 1, rate: 0 });
  const [editingIndex, setEditingIndex] = useState(-1);
  const invoiceRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem("invoice_data_v1");
    if (saved) {
      const parsed = JSON.parse(saved);
      setClient(parsed.client || { name: "", address: "" });
      setInvoiceMeta(
        parsed.invoiceMeta || {
          number: "INV-001",
          date: new Date().toISOString().slice(0, 10),
          taxRate: 18,
        }
      );
      setItems(parsed.items || []);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "invoice_data_v1",
      JSON.stringify({ client, invoiceMeta, items })
    );
  }, [client, invoiceMeta, items]);

  const subtotal = items.reduce((s, it) => s + it.qty * it.rate, 0);
  const taxAmount = +(subtotal * (invoiceMeta.taxRate / 100)).toFixed(2);
  const total = +(subtotal + taxAmount).toFixed(2);

  function handleAddOrUpdateItem(e) {
    e.preventDefault();
    const { description, qty, rate } = itemForm;
    if (!description.trim()) return alert("Please enter description");
    const item = { description: description.trim(), qty: Number(qty), rate: Number(rate) };
    if (editingIndex >= 0) {
      setItems(items.map((it, idx) => (idx === editingIndex ? item : it)));
      setEditingIndex(-1);
    } else {
      setItems([...items, item]);
    }
    setItemForm({ description: "", qty: 1, rate: 0 });
  }

  function handleEditItem(idx) {
    setEditingIndex(idx);
    setItemForm(items[idx]);
  }

  function handleDeleteItem(idx) {
    if (!window.confirm("Delete this item?")) return;
    setItems(items.filter((_, i) => i !== idx));
    if (editingIndex === idx) {
      setEditingIndex(-1);
      setItemForm({ description: "", qty: 1, rate: 0 });
    }
  }

  function exportToPDF() {
    if (!invoiceRef.current) return;
    const opt = {
      margin: [10, 10, 10, 10],
      filename: `${invoiceMeta.number || "invoice"}.pdf`,
      image: { type: "jpeg", quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    };
    html2pdf().set(opt).from(invoiceRef.current).save();
  }

  return (
    <div className="container">
      <h1 className="title">Invoice Builder</h1>
      <div className="buttons">
        <button onClick={exportToPDF}>Export PDF</button>
      </div>

      {/* Invoice Content */}
      <div className="invoice" ref={invoiceRef}>
        <h2>Invoice #{invoiceMeta.number}</h2>
        <p>Date: {invoiceMeta.date}</p>
        <p>
          <strong>Bill To:</strong> {client.name || "Client name"}
        </p>
        <p>{client.address || "Client address"}</p>

        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Amount</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={idx}>
                <td>{it.description}</td>
                <td>{it.qty}</td>
                <td>{it.rate.toFixed(2)}</td>
                <td>{(it.qty * it.rate).toFixed(2)}</td>
                <td>
                  <button onClick={() => handleEditItem(idx)}>Edit</button>
                  <button onClick={() => handleDeleteItem(idx)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="totals">
          <p>Subtotal: {subtotal.toFixed(2)}</p>
          <p>Tax ({invoiceMeta.taxRate}%): {taxAmount.toFixed(2)}</p>
          <p className="grand">Total: {total.toFixed(2)}</p>
        </div>
      </div>

      {/* Item Form */}
      <form className="form" onSubmit={handleAddOrUpdateItem}>
        <input
          type="text"
          placeholder="Description"
          value={itemForm.description}
          onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
        />
        <input
          type="number"
          placeholder="Qty"
          value={itemForm.qty}
          onChange={(e) => setItemForm({ ...itemForm, qty: e.target.value })}
        />
        <input
          type="number"
          placeholder="Rate"
          value={itemForm.rate}
          onChange={(e) => setItemForm({ ...itemForm, rate: e.target.value })}
        />
        <button type="submit">{editingIndex >= 0 ? "Update Item" : "Add Item"}</button>
      </form>
    </div>
  );
}
