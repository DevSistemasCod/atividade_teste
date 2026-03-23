// @ts-nocheck

// Função para transformar vetor em objetos de dados
function transformarVetorEmObjeto(vetor, vetorAnterior = [null, null, null]) {
  let tiposDePeca = ['Grande', 'Media', 'Pequena'];

  // Captura data/hora local
  let localStr = new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour12: false,
  });
  let [dataAtual, horaAtual] = localStr.split(',');
  dataAtual = dataAtual.trim();
  horaAtual = horaAtual.trim();

  // Gera array de objetos apenas se houver mudança
  let objetos = vetor
    .map((quantidade, i) => {
      if (Number(quantidade) !== vetorAnterior[i]) {
        return {
          quantidade: Number(quantidade),
          tipo: tiposDePeca[i],
          data: dataAtual,
          hora: horaAtual,
        };
      } else {
        return null; // sem mudança
      }
    })
    .filter((objeto) => objeto !== null);

  return objetos;
}

// Cria gráfico
function criarGrafico() {
  const canvas = document.getElementById('meuGrafico');

  if (canvas instanceof HTMLCanvasElement) {
    let contexto = canvas.getContext('2d');
    let grafico = new Chart(contexto, {
      type: 'bar',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Quantidade',
            data: [],
            borderWidth: 1,
            backgroundColor: [],
          },
        ],
      },
      options: {
        plugins: {
          legend: {
            labels: {
              font: { size: 20 },
              color: '#697b6dff',
              boxWidth: 0,
            },
          },
        },
        scales: {
          x: { ticks: { font: { size: 18 }, color: '#697b6dff' } },
          y: {
            ticks: { font: { size: 18 }, color: '#697b6dff' },
            beginAtZero: true,
          },
        },
      },
    });

    conectarWebSocket(grafico);
  }
}

// Conecta WebSocket
function conectarWebSocket(grafico) {
  // Conecta ao broker Mosquitto via WebSocket
  let client = mqtt.connect('ws://10.110.22.5:9001'); // IP do broker + porta WebSocket
  let vetorAnterior = [null, null, null];

  // Quando conectar ao broker
  client.on('connect', () => {
    console.log('Conectado ao broker MQTT via WebSocket');
    client.subscribe('fabrica/contador'); // inscreve no tópico
  });

  // Quando receber uma mensagem do broker
  client.on('message', (topic, message) => {
    try {
      let vetor = JSON.parse(message.toString()); // vetor vindo do broker
      console.log('Vetor recebido:', vetor);

      let objetos = transformarVetorEmObjeto(vetor, vetorAnterior);
      // percorre todos os objetos gerados (apenas os que tiveram mudança)
      objetos.forEach((dados) => {
        // atualiza o gráfico com os novos valores
        processamentoMensagem(grafico, dados);
      });

      // atualiza o vetorAnterior para servir de base na próxima comparação
      // (garante que os valores sejam numéricos)
      vetorAnterior = vetor.map((v) => Number(v));
    } catch (erro) {
      console.error('Falha ao processar a mensagem', erro);
    }
  });

  // Reconexão automática
  client.on('close', () => {
    console.warn('Conexão perdida, tentando reconectar em 2s...');
    setTimeout(() => conectarWebSocket(grafico), 2000);
  });

  client.on('error', (erro) => {
    console.error('Erro no cliente MQTT:', erro);
  });
}

// Processa mensagem individual
function processamentoMensagem(grafico, dados) {
  //grafico.data.labels  é o vetor de rótulos (labels) que o Chart.js
  // ele usa no eixo X do gráfico, por exemplo: grafico.data.labels = ['Grande', 'Media', 'Pequena'];
  let indiceTipo = grafico.data.labels.indexOf(dados.tipo);
  //.indexOf(dados.tipo)  procura dentro do vetor labels se já existe esse tipo.
  // se encontrar, devolve o índice (posição) — por exemplo: 'Media' com valor 1
  // caso contrário devolve -1.

  if (indiceTipo === -1) {
    grafico.data.labels.push(dados.tipo);
    grafico.data.datasets[0].data.push(dados.quantidade);
    grafico.data.datasets[0].backgroundColor.push(corPorTipo(dados.tipo));
  } else {
    grafico.data.datasets[0].data[indiceTipo] = dados.quantidade;
  }

  grafico.update();
}

// Define cores por tipo
function corPorTipo(tipo) {
  switch (tipo) {
    case 'Grande':
      return '#fcff32ff';
    case 'Media':
      return '#34e758ff';
    case 'Pequena':
      return '#ba66f5ff';
    default:
      return '#000000';
  }
}

document.addEventListener('DOMContentLoaded', criarGrafico);
