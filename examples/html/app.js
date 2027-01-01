// Hemowind reads the class names in this file too.
const teas = [['Green', 120], ['Black', 180], ['Herbal', 300]]
const clock = document.querySelector('#clock')
let left = 180, timer

const show = () => { clock.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` }

for (const [name, seconds] of teas) {
  const button = document.createElement('button')
  button.className = 'card group text-left transition hover:-translate-y-1 focus-visible:outline-4 outline-tea-500'
  button.innerHTML = `<b class="block text-xl group-hover:text-tea-500">${name}</b>${seconds / 60} minutes`
  button.onclick = () => {
    clearInterval(timer)
    clock.classList.remove('animate-pulse', 'text-tea-500')
    left = seconds
    show()
    timer = setInterval(() => {
      left--
      show()
      if (left) return
      clearInterval(timer)
      clock.classList.add('animate-pulse', 'text-tea-500')
    }, 1000)
  }
  document.querySelector('#teas').append(button)
}

document.querySelector('#theme').onclick = (event) => {
  event.target.textContent = document.documentElement.classList.toggle('dark') ? 'Light' : 'Dark'
}
