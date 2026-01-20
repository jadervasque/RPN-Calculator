# RPN Calculator

Uma calculadora RPN (Notação Polonesa Reversa) moderna com visual elegante e minimalista. **Everytime Free.**

![RPN Calculator](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![Platform](https://img.shields.io/badge/platform-Windows-lightgrey)

## ✨ Características

- **Lógica RPN clássica**: comportamento autêntico da pilha RPN
- **Pilha infinita**: sem limite de 4 níveis
- **Histórico de operações**: acompanhe seus cálculos
- **Persistência**: pilha, histórico e estado da janela são salvos
- **Always-on-top**: mantenha a calculadora sobre outros apps
- **Visual moderno**: design elegante e minimalista
- **Teclado ocultável**: maximize o espaço útil
- **Responsivo**: adapta-se a qualquer tamanho de janela

## ⌨️ Atalhos de Teclado

| Tecla | Função |
|-------|--------|
| `0-9` | Dígitos |
| `,` ou `.` | Separador decimal |
| `Enter` | Empilha/duplica X |
| `+` `-` `*` `/` | Operações básicas |
| `^` | Potenciação |
| `%` | Porcentagem |
| `R` | Raiz quadrada |
| `C` | Troca sinal (+/-) |
| `W` | Swap (X↔Y) |
| `↑` `↓` | Rotaciona pilha |
| `Backspace` | Apaga dígito |
| `Esc` | Limpa X |
| `F` + `Backspace` | Limpa tudo |
| `Ctrl+T` ou `'` | Always-on-top |

## 🚀 Instalação

### Windows (Instalador)
Baixe o instalador na [página de releases](https://github.com/jadervasque/rpn-calculator/releases).

### Desenvolvimento

```bash
# Clone o repositório
git clone https://github.com/jadervasque/rpn-calculator.git
cd rpn-calculator

# Instale as dependências
npm install

# Execute em modo desenvolvimento
npm start

# Gere o executável
npm run dist:exe
```

## 🛠️ Tecnologias

- [Electron](https://www.electronjs.org/) - Framework desktop
- HTML/CSS/JavaScript - Interface
- [Electron Builder](https://www.electron.build/) - Empacotamento

## � Estrutura

```
rpn-calculator/
├── main.js          # Processo principal Electron
├── preload.js       # Bridge de segurança
├── renderer.js      # Lógica da interface
├── rpn-engine.js    # Motor RPN
├── index.html       # Interface
├── styles.css       # Estilos
├── package.json     # Dependências
└── installer.iss    # Script Inno Setup
```

## 🧪 Testes

```bash
npm test
```

## 📜 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👤 Autor

**Jáder Vasque**

- Email: jader.vasque@gmail.com
- GitHub: [@jadervasque](https://github.com/jadervasque)

---

> *Simplicidade e eficiência. Everytime Free.*

