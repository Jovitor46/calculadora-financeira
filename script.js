let chart;
const formatarMoeda = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

// Carregar tema salvo ou detectar tema do sistema
document.addEventListener('DOMContentLoaded', () => {
  const temaSalvo = localStorage.getItem('tema');
  if (temaSalvo) {
    document.body.setAttribute('data-theme', temaSalvo);
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.body.setAttribute('data-theme', 'dark');
  }
});

document.getElementById("btnCalcular").addEventListener("click", calcular);
document.getElementById("btnPDF").addEventListener("click", exportarPDF);
document.getElementById("toggleTema").addEventListener("click", alternarTema);

// Debounce para evitar cálculos excessivos
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

const calcularComDebounce = debounce(calcular, 300);

function calcular() {
  const valor = parseFloat(document.getElementById("valor").value);
  const juros = parseFloat(document.getElementById("juros").value) / 100;
  const tempo = parseInt(document.getElementById("tempo").value);

  const mensagensErro = [];
  if (isNaN(valor) || valor <= 0) mensagensErro.push("Valor mensal deve ser maior que zero");
  if (isNaN(juros) || juros < 0) mensagensErro.push("Taxa de juros deve ser maior ou igual a zero");
  if (isNaN(tempo) || tempo <= 0 || tempo > 600) mensagensErro.push("Tempo deve estar entre 1 e 600 meses");

  if (mensagensErro.length > 0) {
    document.getElementById("resultado").innerHTML = `⚠️ ${mensagensErro.join("<br>⚠️ ")}`;
    return;
  }

  let total = 0;
  let valores = [];
  let meses = [];

  for (let i = 1; i <= tempo; i++) {
    total = (total + valor) * (1 + juros);
    valores.push(total.toFixed(2));
    meses.push("Mês " + i);
  }

  const totalInvestido = valor * tempo;
  const lucro = total - totalInvestido;

  document.getElementById("resultado").innerHTML = `
    💵 <b>Total Investido:</b> ${formatarMoeda.format(totalInvestido)}<br>
    📈 <b>Total Acumulado:</b> ${formatarMoeda.format(total)}<br>
    🟢 <b>Lucro com Juros:</b> ${formatarMoeda.format(lucro)}
  `;

  if (chart) chart.destroy();

  const ctx = document.getElementById("grafico");
  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: meses,
      datasets: [
        {
          label: "Crescimento Mensal (R$)",
          data: valores,
          borderColor: "#00c6ff",
          borderWidth: 3,
          fill: true,
          backgroundColor: "rgba(0,198,255,0.2)",
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: getComputedStyle(document.body).getPropertyValue("--texto") } } },
      scales: {
        x: { ticks: { color: getComputedStyle(document.body).getPropertyValue("--texto") } },
        y: { ticks: { color: getComputedStyle(document.body).getPropertyValue("--texto") } },
      },
    },
  });
}

function alternarTema() {
  const temaAtual = document.body.getAttribute("data-theme");
  const novoTema = temaAtual === "dark" ? "light" : "dark";
  document.body.setAttribute("data-theme", novoTema);
  localStorage.setItem("tema", novoTema);
  
  // Atualizar cores do gráfico se ele existir
  if (chart) {
    chart.options.plugins.legend.labels.color = getComputedStyle(document.body).getPropertyValue("--texto");
    chart.options.scales.x.ticks.color = getComputedStyle(document.body).getPropertyValue("--texto");
    chart.options.scales.y.ticks.color = getComputedStyle(document.body).getPropertyValue("--texto");
    chart.update();
  }
}

async function exportarPDF() {
  try {
    const btnPDF = document.getElementById("btnPDF");
    btnPDF.disabled = true;
    btnPDF.textContent = "📄 Gerando PDF...";

    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();

    const resultado = document.getElementById("resultado").innerText;
    const data = new Date().toLocaleDateString('pt-BR');

    pdf.text("Relatório da Calculadora Financeira", 10, 10);
    pdf.text(`Gerado em: ${data}`, 10, 20);
    pdf.text(resultado, 10, 35);

    const canvas = document.getElementById("grafico");
    const imgData = canvas.toDataURL("image/png");
    pdf.addImage(imgData, "PNG", 10, 60, 180, 100);

    pdf.save("relatorio_financeiro.pdf");
  } catch (error) {
    alert("Erro ao gerar PDF. Por favor, tente novamente.");
  } finally {
    const btnPDF = document.getElementById("btnPDF");
    btnPDF.disabled = false;
    btnPDF.textContent = "📄 Exportar para PDF";
  }
}
