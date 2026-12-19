// The mic is connected to a silent output. Send mono samples to the page in memory only.
class ViewBotCapture extends AudioWorkletProcessor {
  process(inputs) {
    const samples=inputs[0]?.[0];
    if(samples?.length)this.port.postMessage(samples);
    return true;
  }
}
registerProcessor('viewbot-capture', ViewBotCapture);
