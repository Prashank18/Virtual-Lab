import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export default function ExperimentChart({ data, experiment }) {
  const dataKey = experiment.id === "projectile-motion"
    ? "y"
    : experiment.id === "ohms-law" || experiment.type === "circuit"
      ? experiment.id === "rc-circuit" ? "voltage" : "current"
      : experiment.department === "chemistry"
        ? "ph"
        : experiment.type === "sorting" ? "value" : "displacement";
  const name = experiment.id === "projectile-motion"
    ? "Height (m)"
    : experiment.type === "circuit" ? "Current (A)"
      : experiment.id === "rc-circuit" ? "Voltage (V)"
        : experiment.department === "chemistry" ? "pH"
          : experiment.type === "sorting" ? "Value" : "Displacement";

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -14 }}>
        <CartesianGrid strokeDasharray="3 5" stroke="#28383e" vertical={false} />
        <XAxis
          dataKey="t"
          tick={{ fill: "#7e9296", fontSize: 12 }}
          tickLine={false}
          axisLine={{ stroke: "#34464b" }}
          label={{
            value: experiment.type === "circuit" ? "Voltage (V)" : "Time / position",
            position: "insideBottom",
            offset: -2,
            fill: "#7e9296",
            fontSize: 12,
          }}
        />
        <YAxis tick={{ fill: "#7e9296", fontSize: 12 }} tickLine={false} axisLine={false} />
        <Tooltip
          contentStyle={{ background: "#111f25", border: "1px solid #2e4147", borderRadius: 8, color: "#edf2ec", fontSize: 14 }}
          labelStyle={{ color: "#92a7a9" }}
        />
        <Line
          type="monotone"
          dataKey={dataKey}
          name={name}
          stroke="#64cfbd"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: "#f1bc7c", stroke: "#0e191e", strokeWidth: 2 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
