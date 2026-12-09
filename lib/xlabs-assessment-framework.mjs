export const ASSESSMENT_SOURCES = {
  kubernetes: {
    competency: [
      { name: "CNCF / Linux Foundation CKA", url: "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/", retrieved: "2026-09-12" },
      { name: "CNCF CKA", url: "https://www.cncf.io/training/certification/cka/", retrieved: "2026-09-12" },
    ],
    verification: [
      { name: "Kubernetes Documentation", url: "https://kubernetes.io/docs/", retrieved: "2026-09-12" },
    ],
  },
  linux: {
    competency: [
      { name: "Linux Foundation LFCS", url: "https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/", retrieved: "2026-09-12" },
    ],
    verification: [
      { name: "Linux manual pages", url: "https://man7.org/linux/man-pages/", retrieved: "2026-09-12" },
      { name: "Red Hat Enterprise Linux documentation", url: "https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/", retrieved: "2026-09-12" },
    ],
  },
  networking: {
    competency: [
      { name: "CNCF / Linux Foundation CKA — Services and Networking", url: "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/", retrieved: "2026-09-12" },
      { name: "Linux Foundation LFCS — Networking", url: "https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/", retrieved: "2026-09-12" },
      { name: "Cisco CCST Networking", url: "https://learningnetwork.cisco.com/s/ccst-networking", retrieved: "2026-09-12" },
      { name: "Cisco CCNA exam topics", url: "https://learningnetwork.cisco.com/s/ccna-exam-topics", retrieved: "2026-09-12" },
    ],
    verification: [
      { name: "Kubernetes Documentation — Services, Load Balancing, and Networking", url: "https://kubernetes.io/docs/concepts/services-networking/", retrieved: "2026-09-12" },
      { name: "Linux manual pages", url: "https://man7.org/linux/man-pages/", retrieved: "2026-09-12" },
      { name: "RFC Editor", url: "https://www.rfc-editor.org/", retrieved: "2026-09-12" },
      { name: "Cisco documentation", url: "https://www.cisco.com/c/en/us/support/index.html", retrieved: "2026-09-12" },
    ],
  },
};

export const COMPETENCIES = {
  kubernetes: [
    {
      id: "pod-failures",
      label: "Pod failures and container output",
      aliases: /crashloopbackoff|pod[- ]?restarts?|pod failures?|failing pods?|pods? (?:keeps? )?(?:crash|fail)\w*|container (?:logs?|output|state)|exit (?:code|reason)|imagepullbackoff|oomkilled/i,
      scenario: "A Kubernetes Pod keeps restarting with CrashLoopBackOff. What would you inspect first, and how would you use the evidence to narrow the cause?",
      evidence: [/kubectl (?:get|describe)/i, /logs?(?:\s+--previous)?/i, /events?/i, /container state|exit (?:code|reason)|last state/i, /manifest|configuration|recent change/i],
    },
    {
      id: "services-networking",
      label: "Services and networking",
      aliases: /services?|endpoints?|network ?polic(?:y|ies)|coredns|\bdns\b|ingress|gateway api|pod connectivity|kubernetes network/i,
      scenario: "A Kubernetes Service exists, but requests do not reach its Pods. What would you inspect first, and what evidence would distinguish a selector or endpoint problem from a wider network problem?",
      evidence: [/service|svc/i, /selectors?/i, /endpoints?|endpoint slices?/i, /pod labels?/i, /coredns|dns/i, /network polic(?:y|ies)|ingress|gateway/i],
    },
    {
      id: "workloads-scheduling",
      label: "Workloads, rollouts, and scheduling",
      aliases: /deployments?|rollouts?|scheduling|pending pod|nodes?|affinity|taints?|tolerations?|autoscal|configmaps?|secrets?/i,
      scenario: "A Kubernetes Deployment rollout does not complete and some new Pods remain unavailable. What would you inspect first, and how would you verify the blocking condition?",
      evidence: [/rollout status|rollout history/i, /kubectl (?:get|describe)/i, /events?/i, /replicas?|available|ready/i, /scheduling|taints?|affinity|resources?/i, /configmaps?|secrets?/i],
    },
    {
      id: "probes-resources",
      label: "Probes and resource usage",
      aliases: /probes?|readiness|liveness|startup probe|cpu|memory|resource (?:requests?|limits?|usage)/i,
      scenario: "A Kubernetes Pod is running but repeatedly becomes unready. What would you inspect first to distinguish a probe configuration problem from an application or resource problem?",
      evidence: [/describe|events?/i, /readiness|liveness|startup probe/i, /logs?/i, /cpu|memory|resource|metrics/i, /port|path|timeout|threshold/i],
    },
    {
      id: "storage",
      label: "Kubernetes storage",
      aliases: /persistent volume|\bpv\b|\bpvc\b|storage class|volume mount|csi|storage/i,
      scenario: "A Pod remains Pending because its persistent storage is not available. What would you inspect first, and how would you identify whether the problem is the claim, storage class, or provisioner?",
      evidence: [/pvc|persistentvolumeclaim/i, /pv|persistentvolume/i, /storageclass|storage class/i, /events?|describe/i, /csi|provisioner/i, /access modes?|capacity|binding/i],
    },
    {
      id: "cluster-rbac",
      label: "Cluster components and RBAC",
      aliases: /cluster components?|control plane|kubeadm|helm|kustomize|operators?|custom resource|\bcrd\b|\brbac\b|forbidden/i,
      scenario: "A Kubernetes administrator receives a Forbidden response for an operation that should be allowed. What would you inspect first, and how would you verify the effective authorization without broadening access unnecessarily?",
      evidence: [/auth can-i/i, /serviceaccount|service account|user/i, /rolebinding|clusterrolebinding/i, /roles?|clusterroles?/i, /namespace/i, /forbidden|rbac/i],
    },
  ],
  linux: [
    {
      id: "services-processes",
      label: "Services and processes",
      aliases: /services?|systemd|systemctl|journalctl|processes?|startup|fail(?:ing)? to start|daemon/i,
      scenario: "A Linux service that previously worked now fails to start. What would you inspect first, and how would the evidence guide your next step?",
      evidence: [/systemctl status/i, /journalctl/i, /logs?/i, /unit file|configuration|config/i, /dependency|exit code|error/i, /process|port/i],
    },
    {
      id: "performance",
      label: "System performance",
      aliases: /cpu|memory|performance|load average|slow system|process usage|resource usage/i,
      scenario: "A Linux server has become slow and its load is rising. What would you inspect first to distinguish CPU, memory, I/O, and process pressure?",
      evidence: [/top|htop|ps\b|uptime/i, /free|vmstat|memory/i, /iostat|iotop|disk i\/o/i, /load average|cpu/i, /process/i],
    },
    {
      id: "storage-filesystems",
      label: "Storage and filesystems",
      aliases: /disk|storage|filesystem|file system|lvm|inode|mount|swap|space/i,
      scenario: "A Linux filesystem reports that it is full, but the visible files do not explain all of the usage. What would you inspect first, and how would you verify the cause?",
      evidence: [/df(?:\s+-[a-z]+)?\b/i, /du\b/i, /inodes?|df -i/i, /lsof.*deleted|deleted files?/i, /mount|filesystem/i, /lvm|lsblk/i],
    },
    {
      id: "linux-networking",
      label: "Linux networking",
      aliases: /linux network|\bnetworking\b|ipv4|ipv6|hostname resolution|ssh|openssh|packet filtering|port redirect|\bnat\b|static rout|bridge|bond|reverse prox|load balanc/i,
      scenario: "A Linux server cannot reach a remote service. What would you inspect first to separate local addressing, routing, name resolution, filtering, and destination-port problems?",
      evidence: [/ip (?:addr|a|route|r)/i, /ping|traceroute|tracepath/i, /dig|nslookup|getent|resolv/i, /ss\b|netstat|port/i, /nft|iptables|firewall/i, /curl|nc\b|telnet/i],
    },
    {
      id: "permissions-users",
      label: "Users, permissions, and access control",
      aliases: /permissions?|ownership|users?|groups?|\bacl\b|ldap|selinux|access denied/i,
      scenario: "A Linux user can see a file but receives Permission denied when attempting to use it. What would you inspect first, and how would you identify whether Unix permissions, ACLs, or SELinux caused the denial?",
      evidence: [/ls -l|stat\b/i, /owner|group|chmod|chown|permissions?/i, /getfacl|acl/i, /getenforce|ls -z|ausearch|selinux/i, /id\b|groups?\b/i],
    },
    {
      id: "packages-recovery",
      label: "Packages and system recovery",
      aliases: /packages?|repositories|repo|boot|recovery|kernel parameters?|virtual machines?|libvirt|containers?|ssl certificates?/i,
      scenario: "A Linux host fails after a recent package or configuration change. What would you inspect first, and how would you recover while preserving evidence of the cause?",
      evidence: [/package history|dnf|yum|apt|rpm|dpkg/i, /journal|logs?/i, /recent change|configuration|config/i, /rollback|rescue|recovery|previous kernel/i, /backup|snapshot/i],
    },
  ],
  networking: [
    {
      id: "application-connectivity",
      label: "Application and service connectivity",
      aliases: /\bconnectivity\b|application connectivity|service connectivity|service connection|database connectivity|database connection|connection timeout|connection refused|tcp connectivity|devops network|container connectivity|container network\w*/i,
      scenario: "An application can resolve a database hostname, but its TCP connection to the database port times out. What would you inspect first to distinguish application configuration, routing, a listening-service problem, and firewall or security-group filtering?",
      evidence: [/application config|connection string|environment variable/i, /dig|nslookup|getent|dns|resolv/i, /ip route|routing table|route/i, /port|tcp|5432/i, /listen|ss\b|netstat/i, /firewall|security group|network policy|acl/i, /curl|nc\b|telnet/i, /packet capture|tcpdump/i],
    },
    {
      id: "reachability-icmp",
      label: "Reachability and ICMP",
      aliases: /\bping\b|\bicmp\b|host reachability|server reachability|unreachable host/i,
      scenario: "A server does not respond to ping. What would you inspect first to distinguish addressing or routing failure from ICMP filtering or an unavailable destination?",
      evidence: [/ip address|addressing|subnet|mask/i, /gateway|\broute\b|routing table/i, /ping/i, /traceroute|trace route|tracing|tracert|tracepath/i, /arp|neighbor/i, /firewall|acl|icmp filtering/i, /other port|tcp|service/i],
    },
    {
      id: "path-tracing",
      label: "Path tracing",
      aliases: /traceroute|trace route|tracing|tracert|tracepath|path tracing/i,
      scenario: "Traffic reaches some destinations but fails along one network path. What would you inspect first to locate the failing hop and distinguish a routing break from filtered traceroute responses?",
      evidence: [/traceroute|trace route|tracert|tracepath/i, /hop|ttl/i, /routing table|route/i, /icmp|udp|tcp|filter|acl|firewall/i, /compare|working path|source/i],
    },
    {
      id: "static-routing",
      label: "Static routing",
      aliases: /static rout(?:e|es|ing)|default route|next hop/i,
      scenario: "One remote subnet is unreachable after a static route change. What would you inspect first, and how would you verify the prefix, next hop, and return path?",
      evidence: [/routing table|show ip route|ip route/i, /prefix|mask|cidr/i, /next hop|interface/i, /administrative distance|preference/i, /return path|reverse route/i, /ping|traceroute/i],
    },
    {
      id: "ospf",
      label: "OSPF",
      aliases: /\bospf(?:v2|v3)?\b|ospf adjacency|ospf neighbor/i,
      scenario: "Two routers that should exchange routes through OSPF are not forming a full adjacency. What would you inspect first, and which evidence would narrow the mismatch?",
      evidence: [/neighbor|adjacency/i, /interface|link status/i, /area/i, /hello|dead timer|timers?/i, /network type|mtu/i, /authentication/i, /router id/i],
    },
    {
      id: "bgp",
      label: "BGP",
      aliases: /\bbgp\b|ebgp|ibgp|bgp peering|route advertisement/i,
      scenario: "A BGP session is established, but an expected prefix is not being learned by the peer. What would you inspect first, and how would you distinguish advertisement, policy, and best-path causes?",
      evidence: [/neighbor|session|summary/i, /advertised routes?|received routes?|prefix/i, /route map|policy|prefix list|filter/i, /routing table|rib|best path/i, /next hop/i, /as path|local preference|med/i],
    },
    {
      id: "routing-table",
      label: "Routing and forwarding",
      aliases: /\brouting\b|routing problems?|routing troubleshoot|routing table|route selection|forwarding decision|dynamic routing/i,
      scenario: "Traffic to one remote subnet fails while other destinations work. What would you inspect first to identify whether route selection, the next hop, or the return path is responsible?",
      evidence: [/routing table|show ip route|ip route/i, /prefix|longest match|mask/i, /next hop|interface/i, /administrative distance|metric/i, /return path|reverse route/i, /ping|traceroute/i],
    },
    {
      id: "dns",
      label: "DNS and name resolution",
      aliases: /\bdns\b|name resolution|hostname/i,
      scenario: "An application reaches a server by IP address but not by hostname. What would you inspect first, and how would you isolate client, resolver, and authoritative DNS causes?",
      evidence: [/dig|nslookup|host\b/i, /resolver|resolv.conf|dns server/i, /record|a record|aaaa|cname/i, /authoritative|delegation/i, /cache|ttl/i],
    },
    {
      id: "switching-vlan",
      label: "Network access and switching",
      aliases: /\bvlan\b|trunks?|switching|spanning tree|\bstp\b|etherchannel|lacp|mac address table/i,
      scenario: "Hosts in one VLAN cannot reach their gateway after a switch change. What would you inspect first to separate access-port, trunk, VLAN, and spanning-tree problems?",
      evidence: [/vlan|access port/i, /trunk|allowed vlan|native vlan/i, /spanning tree|stp|blocked/i, /mac address table/i, /interface status|link/i, /gateway|arp/i],
    },
    {
      id: "services-security",
      label: "IP services and security controls",
      aliases: /dhcp|\bnat\b|acl|firewall|security group|ports?|listening|ntp|snmp|qos|load balanc/i,
      scenario: "A host is reachable, but an application port cannot be reached. What would you inspect first to distinguish a listening-service problem from filtering, NAT, or path policy?",
      evidence: [/port|tcp|udp/i, /listen|ss\b|netstat/i, /acl|firewall|security group|filter/i, /nat|translation/i, /telnet|nc\b|curl/i, /packet capture|tcpdump|wireshark/i],
    },
  ],
};

export const FALLBACK_COMPETENCY = {
  kubernetes: "pod-failures",
  linux: "services-processes",
  networking: "application-connectivity",
};
