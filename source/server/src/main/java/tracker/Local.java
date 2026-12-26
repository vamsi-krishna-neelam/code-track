package tracker;

import java.nio.file.*;
import java.io.*;
import java.util.*;
import java.security.SecureRandom;
import org.springframework.boot.SpringApplication;

final class Local {
    static final boolean windows = System.getProperty("os.name").startsWith("Windows");
    static final Path root = Path.of(System.getProperty("user.home"),".codetrack-local");
    static final Path data = root.resolve("postgres");
    static final String url = "http://127.0.0.1:8787/";
    static final String port = "55439";
    static Path bin;
    static Path locate() throws IOException {
        if (System.getenv("PG_BIN") != null) return Path.of(System.getenv("PG_BIN"));
        String executable = windows ? "pg_ctl.exe" : "pg_ctl";
        if (Files.exists(root.resolve("pg-bin.txt")))
            return Path.of(Files.readString(root.resolve("pg-bin.txt")).strip());
        for (int v=20;v>=14;v--) {
            Path p = windows ? Path.of(System.getenv("ProgramFiles"),"PostgreSQL",""+v,"bin")
                       : Path.of("/usr/lib/postgresql/"+v+"/bin");
            if (Files.isRegularFile(p.resolve(executable))) return p;
        }
        for (String folder:System.getenv("PATH").split(File.pathSeparator))
            if (Files.isRegularFile(Path.of(folder,executable))) return Path.of(folder);
        throw new IOException("PostgreSQL server tools missing. Install PostgreSQL or set PG_BIN to its bin folder.");
    }
    static void run(String command, String... args) throws Exception {
        var cmd=new ArrayList<String>();
        cmd.add(bin.resolve(command+(windows?".exe":"")).toString());
        Collections.addAll(cmd,args);
        if(new ProcessBuilder(cmd).inheritIO().start().waitFor()!=0)
            throw new IOException(command+" failed. Check "+root.resolve("server.log"));
    }
    static void start() {
        try {
            Files.createDirectories(root);
            bin=locate();
            Path secret=root.resolve("local.key");
            if(!Files.exists(data.resolve("PG_VERSION"))){
                if(Files.exists(data))throw new IOException("Incomplete database folder: "+data);
                byte[] bytes=new byte[32];
                new SecureRandom().nextBytes(bytes);
                if(!Files.exists(secret)) Files.writeString(secret, HexFormat.of().formatHex(bytes),StandardOpenOption.CREATE_NEW);
                if(!windows) Files.setPosixFilePermissions(secret,java.nio.file.attribute.PosixFilePermissions.fromString("rw-------"));
                run("initdb","-D",data.toString(),"-U","codetrack","--auth=scram-sha-256","--pwfile="+secret,"-E","UTF8","--locale=C");
                Files.writeString(root.resolve("pg-bin.txt"),bin.toString());
            }
            String password=Files.readString(secret).strip();
            run("pg_ctl","-D",data.toString(),"-l",root.resolve("server.log").toString(),"-o","-h 127.0.0.1 -p "+port+(windows?"":" -c unix_socket_directories=''"),"-w","start");
            Runtime.getRuntime().addShutdownHook(new Thread(()->{
                try{run("pg_ctl","-D",data.toString(),"-m","fast","-w","stop");}
                catch(Exception e){System.err.println(e.getMessage());}
            }));
            System.setProperty("spring.datasource.url","jdbc:postgresql://127.0.0.1:"+port+"/postgres");
            System.setProperty("spring.datasource.username","codetrack");
            System.setProperty("spring.datasource.password",password);
            System.setProperty("spring.profiles.active","auth,tracker");
            System.setProperty("server.port","8787");
            System.setProperty("server.address","127.0.0.1");
            SpringApplication.run(App.class);
            System.out.println("CodeTrack is ready. Open "+url+"  Press Ctrl+C to stop.");
            if(windows) new ProcessBuilder("rundll32.exe","url.dll,FileProtocolHandler",url).start();
        } catch(Exception e) {
            e.printStackTrace();
            System.exit(1);
        }
    }
}
