// Estado de la expresión actual
let expresionActual = '';

// Referencias del DOM
const pantallaExpresion = document.getElementById('expresion');
const pantallaResultado = document.getElementById('resultado');
const botonesValor = document.querySelectorAll('[data-valor]');
const btnDel = document.getElementById('btn-del');
const btnAc = document.getElementById('btn-ac');
const btnIgual = document.getElementById('btn-igual');

// Funciones matemáticas auxiliares en grados (DEG)
function sinDeg(grados) {
    return Math.sin((grados * Math.PI) / 180);
}

function cosDeg(grados) {
    return Math.cos((grados * Math.PI) / 180);
}

function tanDeg(grados) {
    // Evitar valores infinitos en 90°, 270°, etc.
    if (Math.abs(grados % 180) === 90) {
        throw new Error('Indefinido');
    }
    return Math.tan((grados * Math.PI) / 180);
}

// Actualizar la pantalla superior
function actualizarPantalla() {
    pantallaExpresion.textContent = expresionActual;
    pantallaResultado.classList.remove('error');
}

// Agregar caracteres desde los botones
botonesValor.forEach(boton => {
    boton.addEventListener('click', () => {
        const valor = boton.getAttribute('data-valor');
        expresionActual += valor;
        actualizarPantalla();
    });
});

// Borrar último carácter o función completa (DEL)
btnDel.addEventListener('click', () => {
    const funciones = ['sin(', 'cos(', 'tan(', 'log(', 'ln(', '√('];
    const funcionAlFinal = funciones.find(fn => expresionActual.endsWith(fn));

    if (funcionAlFinal) {
        expresionActual = expresionActual.slice(0, -funcionAlFinal.length);
    } else {
        expresionActual = expresionActual.slice(0, -1);
    }

    actualizarPantalla();
});

// Limpiar todo (AC)
btnAc.addEventListener('click', () => {
    expresionActual = '';
    pantallaExpresion.textContent = '';
    pantallaResultado.textContent = '0';
    pantallaResultado.classList.remove('error');
});

// Evaluar expresión siguiendo el diagrama de flujo del sketch
function calcularResultado() {
    if (expresionActual.trim() === '') return;

    try {
        // Cerrar automáticamente paréntesis abiertos que falten al final
        const abiertos = (expresionActual.match(/\(/g) || []).length;
        const cerrados = (expresionActual.match(/\)/g) || []).length;
        let exprBalanceada = expresionActual;
        if (abiertos > cerrados) {
            exprBalanceada += ')'.repeat(abiertos - cerrados);
        }

        // Traducir símbolos visuales a funciones válidas de JavaScript
        let exprJS = exprBalanceada
            .replace(/×/g, '*')
            .replace(/÷/g, '/')
            .replace(/\^/g, '**')
            .replace(/π/g, 'Math.PI')
            .replace(/√\(/g, 'Math.sqrt(')
            .replace(/sin\(/g, 'sinDeg(')
            .replace(/cos\(/g, 'cosDeg(')
            .replace(/tan\(/g, 'tanDeg(')
            .replace(/log\(/g, 'Math.log10(')
            .replace(/ln\(/g, 'Math.log(');

        // Multiplicación implícita (ej: 2π -> 2*Math.PI, 2(3) -> 2*(3))
        exprJS = exprJS
            .replace(/(\d)(Math\.PI|sinDeg|cosDeg|tanDeg|Math\.sqrt|Math\.log10|Math\.log|\()/g, '$1*$2')
            .replace(/(\))(\d|Math\.PI|\()/g, '$1*$2');

        // Validar que solo contenga caracteres matemáticos permitidos
        const caracteresSeguros = /^[0-9+\-*/().\sMathPIsqrlog10sincoagDeg]+$/;
        if (!caracteresSeguros.test(exprJS)) {
            throw new Error('Sintaxis inválida');
        }

        // Evaluar operación
        const resultado = Function('"use strict"; return (' + exprJS + ')')();

        if (typeof resultado !== 'number' || isNaN(resultado) || !isFinite(resultado)) {
            throw new Error('Error matemático');
        }

        // Redondear decimales flotantes imprecisos (ej: sin(30) = 0.5 exacto)
        const resultadoLimpio = Math.round(resultado * 1e10) / 1e10;

        pantallaExpresion.textContent = exprBalanceada + ' =';
        pantallaResultado.textContent = resultadoLimpio;
        pantallaResultado.classList.remove('error');
        expresionActual = String(resultadoLimpio);

    } catch (error) {
        // Rama "No" del flujo: Mostrar Error
        pantallaResultado.textContent = 'Error de sintaxis';
        pantallaResultado.classList.add('error');
    }
}

btnIgual.addEventListener('click', calcularResultado);

// Soporte opcional para teclado físico
document.addEventListener('keydown', (e) => {
    if ((e.key >= '0' && e.key <= '9') || ['+', '-', '(', ')', '.', '^'].includes(e.key)) {
        expresionActual += e.key;
        actualizarPantalla();
    } else if (e.key === '*') {
        expresionActual += '×';
        actualizarPantalla();
    } else if (e.key === '/') {
        e.preventDefault();
        expresionActual += '÷';
        actualizarPantalla();
    } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        calcularResultado();
    } else if (e.key === 'Backspace') {
        btnDel.click();
    } else if (e.key === 'Escape') {
        btnAc.click();
    }
});
