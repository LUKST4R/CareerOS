const cpp = require("JSCPP")
self.onmessage = ({ data }) => {
  try {
    const outputs = data.tests.map((input) => {
      let output = ""
      cpp.run(data.code, input, {
        stdio: {
          write: (s) => {
            if (output.length > 4000) throw Error("Output limit reached")
            output += s
          },
        },
      })
      return output.trim()
    })
    postMessage({ outputs })
  } catch (e) {
    postMessage({ error: String(e).slice(0, 400) })
  }
}
